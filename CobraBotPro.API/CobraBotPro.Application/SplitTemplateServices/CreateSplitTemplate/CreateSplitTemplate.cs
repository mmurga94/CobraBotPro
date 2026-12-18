using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.SplitTemplateServices.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SplitTemplateServices.CreateSplitTemplate;

public record CreateSplitTemplateRequest(SplitTemplateInput Input) : IRequest<CommandResponse<int>>;

public class CreateSplitTemplateHandler(
    ISplitTemplateRepository templateRepository,
    IDebtorRepository debtorRepository,
    IUnitOfWork unitOfWork)
    : IRequestHandler<CreateSplitTemplateRequest, CommandResponse<int>>
{
    public async Task<CommandResponse<int>> Handle(CreateSplitTemplateRequest request, CancellationToken cancellationToken)
    {
        var (error, valid) = await SplitTemplateValidator.ValidateAsync(request.Input, debtorRepository);
        if (valid is null)
            return CommandResponse.Failure<int>(error!, ErrorType.BadRequest);

        SplitTemplate template = SplitTemplate.Create(valid.Name, valid.ConsumptionDescription, valid.MyAmount, valid.Parts);
        await templateRepository.AddAsync(template);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(template.Id);
    }
}
