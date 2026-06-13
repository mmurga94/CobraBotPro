using CobraBotPro.Application.BudgetServices.CreateBudget.Models;
using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.CreateBudget.RequestAndHandler;

public class CreateBudgetRequest : IRequest<CommandResponse<CreateBudgetResponse>>
{
    public int? CategoryId { get; init; }
    public int? SuperCategoryId { get; init; }
    public decimal Amount { get; init; }
}
