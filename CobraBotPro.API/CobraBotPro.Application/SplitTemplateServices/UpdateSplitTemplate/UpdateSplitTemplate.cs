using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.SplitTemplateServices.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SplitTemplateServices.UpdateSplitTemplate;

public record UpdateSplitTemplateRequest(int Id, SplitTemplateInput Input) : IRequest<CommandResponse<Unit>>;

/// <summary>Reemplaza todo: nombre, la parte del usuario y las personas con lo suyo.</summary>
public class UpdateSplitTemplateHandler(
    ISplitTemplateRepository templateRepository,
    IDebtorRepository debtorRepository,
    IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateSplitTemplateRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdateSplitTemplateRequest request, CancellationToken cancellationToken)
    {
        SplitTemplate? template = await templateRepository.GetByIdAsync(request.Id);
        if (template is null)
            return CommandResponse.Failure<Unit>("La plantilla ya no existe.", ErrorType.NotFound);

        var (error, valid) = await SplitTemplateValidator.ValidateAsync(request.Input, debtorRepository);
        if (valid is null)
            return CommandResponse.Failure<Unit>(error!, ErrorType.BadRequest);

        template.Update(valid.Name, valid.ConsumptionDescription, valid.MyAmount, valid.Parts);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
