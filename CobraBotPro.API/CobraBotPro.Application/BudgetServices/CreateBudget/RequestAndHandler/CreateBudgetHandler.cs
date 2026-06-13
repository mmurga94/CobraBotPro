using CobraBotPro.Application.BudgetServices.CreateBudget.Models;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.CreateBudget.RequestAndHandler;

public class CreateBudgetHandler(
    IBudgetRepository budgetRepository,
    IExpenseCategoryRepository categoryRepository,
    IUnitOfWork unitOfWork)
    : IRequestHandler<CreateBudgetRequest, CommandResponse<CreateBudgetResponse>>
{
    public async Task<CommandResponse<CreateBudgetResponse>> Handle(CreateBudgetRequest request, CancellationToken cancellationToken)
    {
        if (request.Amount <= 0)
            return CommandResponse.Failure<CreateBudgetResponse>(
                "El monto debe ser mayor a 0.", ErrorType.BadRequest);

        if (await categoryRepository.GetByIdAsync(request.CategoryId) is null)
            return CommandResponse.Failure<CreateBudgetResponse>(
                "La categoría no existe.", ErrorType.BadRequest);

        if (await budgetRepository.ExistsForCategoryAsync(request.CategoryId))
            return CommandResponse.Failure<CreateBudgetResponse>(
                "Ya existe un presupuesto para esa categoría.", ErrorType.BadRequest);

        Budget budget = Budget.Create(request.CategoryId, request.Amount);
        Budget created = await budgetRepository.CreateAsync(budget);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateBudgetResponse { BudgetId = created.Id });
    }
}
