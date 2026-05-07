using CobraBotPro.Application.ExpenseSuperCategoryServices.GetExpenseSuperCategories.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseSuperCategoryServices.GetExpenseSuperCategories.RequestAndHandler;

public class GetExpenseSuperCategoriesHandler(IExpenseSuperCategoryRepository superCategoryRepository)
    : IRequestHandler<GetExpenseSuperCategoriesRequest, IEnumerable<GetExpenseSuperCategoriesResponse>>
{
    public async Task<IEnumerable<GetExpenseSuperCategoriesResponse>> Handle(GetExpenseSuperCategoriesRequest request, CancellationToken cancellationToken)
    {
        IEnumerable<ExpenseSuperCategory> superCategories = await superCategoryRepository.GetByUserAsync();

        return superCategories.Select(s => new GetExpenseSuperCategoriesResponse
        {
            Id = s.Id,
            Name = s.Name,
            Color = s.Color,
            Icon = s.Icon,
            Categories = s.Categories.Select(c => new GetExpenseSuperCategoriesResponse.CategorySummary
            {
                Id = c.Id,
                Name = c.Name,
                Color = c.Color,
                Icon = c.Icon,
            }),
        });
    }
}
