using CobraBotPro.Application.IncomeServices.GetIncomes.Models;
using MediatR;

namespace CobraBotPro.Application.IncomeServices.GetIncomes.RequestAndHandler;

public class GetIncomesRequest : IRequest<IEnumerable<GetIncomesResponse>>
{
    public DateTime? StartDate { get; init; }
    public DateTime? EndDate { get; init; }
}
