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
    IExpenseSuperCategoryRepository superCategoryRepository,
    IUnitOfWork unitOfWork)
    : IRequestHandler<CreateBudgetRequest, CommandResponse<CreateBudgetResponse>>
{
    public async Task<CommandResponse<CreateBudgetResponse>> Handle(CreateBudgetRequest request, CancellationToken cancellationToken)
    {
        if (request.Amount <= 0)
            return CommandResponse.Failure<CreateBudgetResponse>(
                "El monto debe ser mayor a 0.", ErrorType.BadRequest);

        if (request.CategoryId.HasValue == request.SuperCategoryId.HasValue)
            return CommandResponse.Failure<CreateBudgetResponse>(
                "Debes indicar una categoría o una super categoría, pero no ambas.", ErrorType.BadRequest);

        Budget budget;

        if (request.CategoryId.HasValue)
        {
            if (await categoryRepository.GetByIdAsync(request.CategoryId.Value) is null)
                return CommandResponse.Failure<CreateBudgetResponse>(
                    "La categoría no existe.", ErrorType.BadRequest);

            if (await budgetRepository.ExistsForCategoryAsync(request.CategoryId.Value))
                return CommandResponse.Failure<CreateBudgetResponse>(
                    "Ya existe un presupuesto para esa categoría.", ErrorType.BadRequest);

            budget = Budget.CreateForCategory(request.CategoryId.Value, request.Amount);
        }
        else
        {
            if (await superCategoryRepository.GetByIdAsync(request.SuperCategoryId!.Value) is null)
                return CommandResponse.Failure<CreateBudgetResponse>(
                    "La super categoría no existe.", ErrorType.BadRequest);

            if (await budgetRepository.ExistsForSuperCategoryAsync(request.SuperCategoryId.Value))
                return CommandResponse.Failure<CreateBudgetResponse>(
                    "Ya existe un presupuesto para esa super categoría.", ErrorType.BadRequest);

            budget = Budget.CreateForSuperCategory(request.SuperCategoryId.Value, request.Amount);
        }

        Budget created = await budgetRepository.CreateAsync(budget);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateBudgetResponse { BudgetId = created.Id });
    }
}
