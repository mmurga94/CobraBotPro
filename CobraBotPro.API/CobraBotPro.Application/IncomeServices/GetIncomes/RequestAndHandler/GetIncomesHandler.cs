using CobraBotPro.Application.IncomeServices.GetIncomes.Models;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.IncomeServices.GetIncomes.RequestAndHandler;

public class GetIncomesHandler(IIncomeRepository incomeRepository)
    : IRequestHandler<GetIncomesRequest, IEnumerable<GetIncomesResponse>>
{
    public async Task<IEnumerable<GetIncomesResponse>> Handle(GetIncomesRequest request, CancellationToken cancellationToken)
    {
        var incomes = await incomeRepository.GetByUserAsync(request.StartDate, request.EndDate);

        return incomes.Select(i => new GetIncomesResponse
        {
            Id = i.Id,
            Description = i.Description,
            Amount = i.Amount,
            Date = i.Date,
        });
    }
}
