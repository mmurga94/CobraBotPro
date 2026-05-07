using CobraBotPro.Application.ExpenseServices.GetExpenseCategories.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetExpenseCategories.RequestAndHandler;

public class GetExpenseCategoriesHandler(IExpenseCategoryRepository categoryRepository)
    : IRequestHandler<GetExpenseCategoriesRequest, IEnumerable<GetExpenseCategoriesResponse>>
{
    public async Task<IEnumerable<GetExpenseCategoriesResponse>> Handle(GetExpenseCategoriesRequest request, CancellationToken cancellationToken)
    {
        IEnumerable<ExpenseCategory> categories = await categoryRepository.GetByUserAsync();

        return categories.Select(c => new GetExpenseCategoriesResponse
        {
            Id = c.Id,
            Name = c.Name,
            Color = c.Color,
            Icon = c.Icon,
            SuperCategoryId = c.SuperCategoryId,
            SuperCategoryName = c.SuperCategory?.Name,
            SuperCategoryColor = c.SuperCategory?.Color,
            SuperCategoryIcon = c.SuperCategory?.Icon,
        });
    }
}
