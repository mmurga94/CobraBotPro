using CobraBotPro.Application.Common;
using CobraBotPro.Application.IncomeServices.CreateIncome.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.IncomeServices.CreateIncome.RequestAndHandler;

public class CreateIncomeHandler(IIncomeRepository incomeRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateIncomeRequest, CommandResponse<CreateIncomeResponse>>
{
    public async Task<CommandResponse<CreateIncomeResponse>> Handle(CreateIncomeRequest request, CancellationToken cancellationToken)
    {
        Income created = await incomeRepository.CreateAsync(Income.Create(request.Description.Trim(), request.Amount, request.Date));
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateIncomeResponse { IncomeId = created.Id });
    }
}
