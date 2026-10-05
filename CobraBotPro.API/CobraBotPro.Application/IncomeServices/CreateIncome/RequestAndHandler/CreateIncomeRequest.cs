using CobraBotPro.Application.Common;
using CobraBotPro.Application.IncomeServices.CreateIncome.Models;
using MediatR;

namespace CobraBotPro.Application.IncomeServices.CreateIncome.RequestAndHandler;

public class CreateIncomeRequest : IRequest<CommandResponse<CreateIncomeResponse>>
{
    public string Description { get; init; } = string.Empty;
    public decimal Amount { get; init; }
    public DateTime Date { get; init; }
}
