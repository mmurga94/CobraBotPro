using CobraBotPro.Application.Enums;
using CobraBotPro.Application.SplitTemplateServices.Common;
using CobraBotPro.Application.SplitTemplateServices.CreateSplitTemplate;
using CobraBotPro.Application.SplitTemplateServices.UpdateSplitTemplate;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using Moq;

namespace CobraBotPro.Application.Tests.SplitTemplateServices;

public class SplitTemplateHandlerTests
{
    private readonly Mock<ISplitTemplateRepository> _templates = new();
    private readonly Mock<IDebtorRepository> _debtors = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();

    public SplitTemplateHandlerTests()
    {
        // Los deudores del usuario: Juan (1) y Pedro (2).
        _debtors.Setup(x => x.GetDebtorsAsync(null)).ReturnsAsync([DebtorWithId(1, "Juan"), DebtorWithId(2, "Pedro")]);
    }

    private static Debtor DebtorWithId(int id, string name)
    {
        var debtor = Debtor.Create(name, null).Entity;
        typeof(Debtor).GetProperty(nameof(Debtor.Id))!.SetValue(debtor, id);
        return debtor;
    }

    private CreateSplitTemplateHandler CreateHandler() => new(_templates.Object, _debtors.Object, _unitOfWork.Object);

    private UpdateSplitTemplateHandler UpdateHandler() => new(_templates.Object, _debtors.Object, _unitOfWork.Object);

    private static SplitTemplateInput SeguroDeMama(params SplitTemplatePartInput[] parts) => new()
    {
        Name = "  Seguro de mamá ",
        ConsumptionDescription = " PACIFICO SEGUROS ",
        MyAmount = 100.004m,
        Parts = parts.Length > 0 ? parts : [new(1, 200m), new(2, 200m)],
    };

    [Fact]
    public async Task Crea_la_plantilla_con_la_parte_del_usuario_y_la_de_cada_uno()
    {
        SplitTemplate? saved = null;
        _templates.Setup(x => x.AddAsync(It.IsAny<SplitTemplate>())).Callback<SplitTemplate>(t => saved = t);

        var result = await CreateHandler().Handle(new CreateSplitTemplateRequest(SeguroDeMama()), default);

        result.IsSuccess.Should().BeTrue();
        saved.Should().NotBeNull();
        saved!.Name.Should().Be("Seguro de mamá");
        saved.ConsumptionDescription.Should().Be("PACIFICO SEGUROS");
        saved.MyAmount.Should().Be(100m);
        saved.Parts.Select(p => (p.DebtorId, p.Amount)).Should().Equal((1, 200m), (2, 200m));
        _unitOfWork.Verify(x => x.SaveChangesAsync(), Times.Once);
    }

    [Theory]
    [InlineData(1, 0, "mayor que 0")]
    [InlineData(3, 50, "ya no está")]
    public async Task No_guarda_partes_invalidas(int debtorId, decimal amount, string reason)
    {
        var result = await CreateHandler().Handle(
            new CreateSplitTemplateRequest(SeguroDeMama(new SplitTemplatePartInput(debtorId, amount))), default);

        result.IsFailure.Should().BeTrue();
        result.ErrorType.Should().Be(ErrorType.BadRequest);
        result.ErrorMessage.Should().Contain(reason);
        _unitOfWork.Verify(x => x.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task No_repite_a_una_persona_ni_queda_sin_nadie()
    {
        var repeated = await CreateHandler().Handle(
            new CreateSplitTemplateRequest(SeguroDeMama(new(1, 100m), new(1, 100m))), default);
        var empty = await CreateHandler().Handle(
            new CreateSplitTemplateRequest(SeguroDeMama() with { Parts = [] }), default);

        repeated.ErrorMessage.Should().Be("Cada persona va una sola vez.");
        empty.ErrorMessage.Should().Be("Agrega al menos a una persona que te deba.");
    }

    [Fact]
    public async Task Al_actualizar_reemplaza_las_personas()
    {
        var template = SplitTemplate.Create("Seguro", null, 0m, [(1, 250m), (2, 250m)]);
        _templates.Setup(x => x.GetByIdAsync(7)).ReturnsAsync(template);

        var result = await UpdateHandler().Handle(
            new UpdateSplitTemplateRequest(7, SeguroDeMama(new SplitTemplatePartInput(2, 400m))), default);

        result.IsSuccess.Should().BeTrue();
        template.MyAmount.Should().Be(100m);
        template.Parts.Select(p => (p.DebtorId, p.Amount)).Should().Equal((2, 400m));
    }

    [Fact]
    public async Task Actualizar_una_que_no_existe_es_404()
    {
        var result = await UpdateHandler().Handle(new UpdateSplitTemplateRequest(99, SeguroDeMama()), default);

        result.ErrorType.Should().Be(ErrorType.NotFound);
    }
}
