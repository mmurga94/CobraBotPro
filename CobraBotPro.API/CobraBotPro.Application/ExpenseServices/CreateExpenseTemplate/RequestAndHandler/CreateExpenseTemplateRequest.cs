using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpenseTemplate.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CreateExpenseTemplate.RequestAndHandler;

public class CreateExpenseTemplateRequest : IRequest<CommandResponse<CreateExpenseTemplateResponse>>
{
    public string Description { get; init; } = string.Empty;
    public int? CategoryId { get; init; }
    public int? PaymentMethodId { get; init; }
}
