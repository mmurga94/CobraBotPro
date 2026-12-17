using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Application.BudgetServices.CreateBudget.Models;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.CreateBudget.RequestAndHandler;

public class CreateBudgetHandler(
    IBudgetRepository budgetRepository,
    IExpenseCategoryRepository categoryRepository,
    IExpenseSuperCategoryRepository superCategoryRepository,
    IUnitOfWork unitOfWork)
    : IRequestHandler<CreateBudgetRequest, CommandResponse<CreateBudgetResponse>>
{
    public async Task<CommandResponse<CreateBudgetResponse>> Handle(CreateBudgetRequest request, CancellationToken cancellationToken)
    {
        if (request.Amount <= 0)
            return Failure("El monto debe ser mayor a 0.");

        if (BudgetRules.ValidateWeeklyAmount(request.WeeklyAmount) is { } weeklyError)
            return Failure(weeklyError);

        var kind = request.Kind ?? BudgetKind.Variable;
        Budget budget;

        if (request.CategoryIds is { Count: > 0 } categoryIds)
        {
            if (request.CategoryId.HasValue || request.SuperCategoryId.HasValue)
                return Failure("Un fondo compartido no lleva categoría ni super categoría propia.");

            var name = request.Name?.Trim();
            if (string.IsNullOrEmpty(name))
                return Failure("Ponle un nombre al fondo.");
            if (name.Length > BudgetRules.MaxPoolNameLength)
                return Failure($"El nombre puede tener hasta {BudgetRules.MaxPoolNameLength} caracteres.");

            var categories = (await categoryRepository.GetByUserAsync()).ToList();
            var budgets = await budgetRepository.GetByUserAsync();
            if (BudgetRules.ValidatePoolCategories(categoryIds, categories, budgets) is { } poolError)
                return Failure(poolError);

            budget = Budget.CreatePool(
                name,
                request.Color ?? BudgetCalculator.PoolColor,
                request.Icon ?? BudgetCalculator.PoolIcon,
                categories.Where(c => categoryIds.Contains(c.Id)),
                request.Amount,
                kind,
                request.WeeklyAmount);
        }
        else if (request.CategoryId.HasValue == request.SuperCategoryId.HasValue)
        {
            return Failure("Debes indicar una categoría o una super categoría, pero no ambas.");
        }
        else if (request.CategoryId.HasValue)
        {
            if (await categoryRepository.GetByIdAsync(request.CategoryId.Value) is null)
                return Failure("La categoría no existe.");

            if (await budgetRepository.ExistsForCategoryAsync(request.CategoryId.Value))
                return Failure("Ya existe un presupuesto para esa categoría.");

            if (BudgetRules.ValidateCategoryNotInPool(request.CategoryId.Value, await budgetRepository.GetByUserAsync()) is { } poolError)
                return Failure(poolError);

            budget = Budget.CreateForCategory(request.CategoryId.Value, request.Amount, kind, request.WeeklyAmount);
        }
        else
        {
            if (await superCategoryRepository.GetByIdAsync(request.SuperCategoryId!.Value) is null)
                return Failure("La super categoría no existe.");

            if (await budgetRepository.ExistsForSuperCategoryAsync(request.SuperCategoryId.Value))
                return Failure("Ya existe un presupuesto para esa super categoría.");

            budget = Budget.CreateForSuperCategory(request.SuperCategoryId.Value, request.Amount, kind, request.WeeklyAmount);
        }

        BudgetRules.MakeSuperVariableIfAnyInsideIs(
            budget,
            await budgetRepository.GetByUserAsync(),
            (await categoryRepository.GetByUserAsync()).ToList());

        Budget created = await budgetRepository.CreateAsync(budget);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateBudgetResponse { BudgetId = created.Id });
    }

    private static CommandResponse<CreateBudgetResponse> Failure(string message)
        => CommandResponse.Failure<CreateBudgetResponse>(message, ErrorType.BadRequest);
}
