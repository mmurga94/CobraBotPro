using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.UpdateExpenseCategory.RequestAndHandler;

public class UpdateExpenseCategoryHandler(
    IExpenseCategoryRepository categoryRepository,
    IExpenseSuperCategoryRepository superCategoryRepository,
    ICategoryAiAssignmentService aiAssignmentService,
    IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateExpenseCategoryRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdateExpenseCategoryRequest request, CancellationToken cancellationToken)
    {
        ExpenseCategory? category = await categoryRepository.GetByIdAsync(request.Id);

        if (category is null)
            return CommandResponse.Failure<Unit>("Categoría no encontrada", ErrorType.NotFound);

        var allCats = await categoryRepository.GetByUserAsync();
        if (allCats.Any(c => c.Id != request.Id && c.Name.Trim().Equals(request.Name.Trim(), StringComparison.OrdinalIgnoreCase)))
            return CommandResponse.Failure<Unit>("Ya existe una categoría con ese nombre.", ErrorType.BadRequest);

        string finalColor;
        string finalIcon;

        if (request.UseAi && request.AvailableIcons is { Count: > 0 })
        {
            var allSuperCats = await superCategoryRepository.GetByUserAsync();
            var existingColors = allCats.Select(c => c.Color)
                .Concat(allSuperCats.Select(s => s.Color))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            var existingIcons = allCats.Select(c => c.Icon)
                .Concat(allSuperCats.Select(s => s.Icon))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            var assignment = await aiAssignmentService.AssignAsync(
                request.Name,
                request.AvailableIcons,
                existingColors,
                existingIcons,
                cancellationToken);

            finalColor = assignment.Color;
            finalIcon = assignment.Icon;
        }
        else
        {
            if (string.IsNullOrWhiteSpace(request.Color) || string.IsNullOrWhiteSpace(request.Icon))
            {
                return CommandResponse.Failure<Unit>(
                    "Color e icono son requeridos cuando no se usa asignación automática",
                    ErrorType.BadRequest);
            }
            finalColor = request.Color;
            finalIcon = request.Icon;
        }

        category.Update(request.Name, finalColor, finalIcon, request.SuperCategoryId);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
