using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.ExpenseServices.CreateExpenseCategory.Models;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CreateExpenseCategory.RequestAndHandler;

public class CreateExpenseCategoryHandler(
    IExpenseCategoryRepository categoryRepository,
    IExpenseSuperCategoryRepository superCategoryRepository,
    ICategoryAiAssignmentService aiAssignmentService,
    IUnitOfWork unitOfWork)
    : IRequestHandler<CreateExpenseCategoryRequest, CommandResponse<CreateExpenseCategoryResponse>>
{
    public async Task<CommandResponse<CreateExpenseCategoryResponse>> Handle(CreateExpenseCategoryRequest request, CancellationToken cancellationToken)
    {
        var existingCategories = await categoryRepository.GetByUserAsync();
        var existingSuperCategories = await superCategoryRepository.GetByUserAsync();

        if (existingCategories.Any(c => c.Name.Trim().Equals(request.Name.Trim(), StringComparison.OrdinalIgnoreCase)))
            return CommandResponse.Failure<CreateExpenseCategoryResponse>(
                "Ya existe una categoría con ese nombre.", ErrorType.BadRequest);

        var existingColors = existingCategories.Select(c => c.Color)
            .Concat(existingSuperCategories.Select(s => s.Color))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var existingIcons = existingCategories.Select(c => c.Icon)
            .Concat(existingSuperCategories.Select(s => s.Icon))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var assignment = await aiAssignmentService.AssignAsync(
            request.Name,
            request.AvailableIcons,
            existingColors,
            existingIcons,
            cancellationToken);

        ExpenseCategory category = ExpenseCategory.Create(
            request.Name,
            assignment.Color,
            assignment.Icon,
            request.SuperCategoryId);

        ExpenseCategory created = await categoryRepository.CreateAsync(category);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateExpenseCategoryResponse { CategoryId = created.Id });
    }
}
