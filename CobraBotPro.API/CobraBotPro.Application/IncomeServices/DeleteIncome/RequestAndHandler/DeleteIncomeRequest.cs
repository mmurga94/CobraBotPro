using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.IncomeServices.DeleteIncome.RequestAndHandler;

public class DeleteIncomeRequest : IRequest<CommandResponse<Unit>>
{
    public int IncomeId { get; init; }
}
