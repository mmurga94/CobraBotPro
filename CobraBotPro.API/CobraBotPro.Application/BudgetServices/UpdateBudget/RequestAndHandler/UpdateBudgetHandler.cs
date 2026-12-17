using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.UpdateBudget.RequestAndHandler;

public class UpdateBudgetHandler(
    IBudgetRepository budgetRepository,
    IExpenseCategoryRepository categoryRepository,
    IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateBudgetRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdateBudgetRequest request, CancellationToken cancellationToken)
    {
        if (request.Amount <= 0)
            return Failure("El monto debe ser mayor a 0.");

        Budget? budget = await budgetRepository.GetByIdAsync(request.Id);
        if (budget is null)
            return CommandResponse.Failure<Unit>("El presupuesto no existe.", ErrorType.NotFound);

        if (request.Kind is { } kind)
        {
            if (BudgetRules.ValidateWeeklyAmount(request.WeeklyAmount) is { } weeklyError)
                return Failure(weeklyError);
            budget.SetKind(kind, request.WeeklyAmount);
        }

        if (budget.IsPool && (request.CategoryIds is not null || request.Name is not null || request.Color is not null || request.Icon is not null))
        {
            var name = request.Name?.Trim() ?? budget.Name ?? string.Empty;
            if (name.Length == 0)
                return Failure("Ponle un nombre al fondo.");
            if (name.Length > BudgetRules.MaxPoolNameLength)
                return Failure($"El nombre puede tener hasta {BudgetRules.MaxPoolNameLength} caracteres.");

            var categories = (await categoryRepository.GetByUserAsync()).ToList();
            var categoryIds = request.CategoryIds ?? budget.PoolCategories.Select(c => c.Id).ToList();
            if (BudgetRules.ValidatePoolCategories(categoryIds, categories, await budgetRepository.GetByUserAsync(), budget) is { } poolError)
                return Failure(poolError);

            budget.UpdatePool(
                name,
                request.Color ?? budget.Color ?? BudgetCalculator.PoolColor,
                request.Icon ?? budget.Icon ?? BudgetCalculator.PoolIcon,
                categories.Where(c => categoryIds.Contains(c.Id)));
        }

        budget.Update(request.Amount);
        BudgetRules.MakeSuperVariableIfAnyInsideIs(
            budget,
            await budgetRepository.GetByUserAsync(),
            (await categoryRepository.GetByUserAsync()).ToList());
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }

    private static CommandResponse<Unit> Failure(string message) => CommandResponse.Failure<Unit>(message, ErrorType.BadRequest);
}
