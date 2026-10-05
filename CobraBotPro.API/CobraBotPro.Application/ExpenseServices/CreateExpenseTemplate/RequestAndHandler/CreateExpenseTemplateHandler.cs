using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpenseTemplate.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CreateExpenseTemplate.RequestAndHandler;

public class CreateExpenseTemplateHandler(IExpenseTemplateRepository templateRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateExpenseTemplateRequest, CommandResponse<CreateExpenseTemplateResponse>>
{
    public async Task<CommandResponse<CreateExpenseTemplateResponse>> Handle(CreateExpenseTemplateRequest request, CancellationToken cancellationToken)
    {
        ExpenseTemplate template = ExpenseTemplate.Create(request.Description.Trim(), request.CategoryId, request.PaymentMethodId);
        ExpenseTemplate created = await templateRepository.CreateAsync(template);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateExpenseTemplateResponse { TemplateId = created.Id });
    }
}
