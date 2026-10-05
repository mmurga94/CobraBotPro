using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.IncomeServices.UpdateIncome.RequestAndHandler;

public class UpdateIncomeRequest : IRequest<CommandResponse<Unit>>
{
    public int IncomeId { get; init; }
    public string Description { get; init; } = string.Empty;
    public decimal Amount { get; init; }
    public DateTime Date { get; init; }
}
