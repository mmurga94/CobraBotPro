using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.ExpenseSuperCategoryServices.CreateExpenseSuperCategory.Models;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseSuperCategoryServices.CreateExpenseSuperCategory.RequestAndHandler;

public class CreateExpenseSuperCategoryHandler(
    IExpenseSuperCategoryRepository superCategoryRepository,
    IExpenseCategoryRepository categoryRepository,
    ICategoryAiAssignmentService aiAssignmentService,
    IUnitOfWork unitOfWork)
    : IRequestHandler<CreateExpenseSuperCategoryRequest, CommandResponse<CreateExpenseSuperCategoryResponse>>
{
    public async Task<CommandResponse<CreateExpenseSuperCategoryResponse>> Handle(CreateExpenseSuperCategoryRequest request, CancellationToken cancellationToken)
    {
        var existingSuperCategories = await superCategoryRepository.GetByUserAsync();
        var existingCategories = await categoryRepository.GetByUserAsync();

        if (existingSuperCategories.Any(s => s.Name.Trim().Equals(request.Name.Trim(), StringComparison.OrdinalIgnoreCase)))
            return CommandResponse.Failure<CreateExpenseSuperCategoryResponse>(
                "Ya existe una super categoría con ese nombre.", ErrorType.BadRequest);

        var existingColors = existingSuperCategories.Select(s => s.Color)
            .Concat(existingCategories.Select(c => c.Color))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var existingIcons = existingSuperCategories.Select(s => s.Icon)
            .Concat(existingCategories.Select(c => c.Icon))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var assignment = await aiAssignmentService.AssignAsync(
            request.Name,
            request.AvailableIcons,
            existingColors,
            existingIcons,
            cancellationToken);

        ExpenseSuperCategory superCategory = ExpenseSuperCategory.Create(request.Name, assignment.Color, assignment.Icon);
        ExpenseSuperCategory created = await superCategoryRepository.CreateAsync(superCategory);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateExpenseSuperCategoryResponse { SuperCategoryId = created.Id });
    }
}
