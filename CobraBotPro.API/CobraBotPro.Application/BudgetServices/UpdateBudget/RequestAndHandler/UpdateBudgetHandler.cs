using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.UpdateBudget.RequestAndHandler;

public class UpdateBudgetHandler(IBudgetRepository budgetRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateBudgetRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdateBudgetRequest request, CancellationToken cancellationToken)
    {
        if (request.Amount <= 0)
            return CommandResponse.Failure<Unit>("El monto debe ser mayor a 0.", ErrorType.BadRequest);

        Budget? budget = await budgetRepository.GetByIdAsync(request.Id);
        if (budget is null)
            return CommandResponse.Failure<Unit>("El presupuesto no existe.", ErrorType.NotFound);

        budget.Update(request.Amount);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
