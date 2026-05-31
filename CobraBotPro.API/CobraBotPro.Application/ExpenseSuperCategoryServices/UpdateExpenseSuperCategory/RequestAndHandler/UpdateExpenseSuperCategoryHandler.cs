using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseSuperCategoryServices.UpdateExpenseSuperCategory.RequestAndHandler;

public class UpdateExpenseSuperCategoryHandler(
    IExpenseSuperCategoryRepository superCategoryRepository,
    IExpenseCategoryRepository categoryRepository,
    ICategoryAiAssignmentService aiAssignmentService,
    IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateExpenseSuperCategoryRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdateExpenseSuperCategoryRequest request, CancellationToken cancellationToken)
    {
        ExpenseSuperCategory? superCategory = await superCategoryRepository.GetByIdAsync(request.Id);

        if (superCategory is null)
            return CommandResponse.Failure<Unit>("Super categoría no encontrada", ErrorType.NotFound);

        var allSuperCats = await superCategoryRepository.GetByUserAsync();
        if (allSuperCats.Any(s => s.Id != request.Id && s.Name.Trim().Equals(request.Name.Trim(), StringComparison.OrdinalIgnoreCase)))
            return CommandResponse.Failure<Unit>("Ya existe una super categoría con ese nombre.", ErrorType.BadRequest);

        string finalColor;
        string finalIcon;

        if (request.UseAi && request.AvailableIcons is { Count: > 0 })
        {
            var allCats = await categoryRepository.GetByUserAsync();
            var existingColors = allSuperCats.Select(s => s.Color)
                .Concat(allCats.Select(c => c.Color))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            var existingIcons = allSuperCats.Select(s => s.Icon)
                .Concat(allCats.Select(c => c.Icon))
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

        superCategory.Update(request.Name, finalColor, finalIcon);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
