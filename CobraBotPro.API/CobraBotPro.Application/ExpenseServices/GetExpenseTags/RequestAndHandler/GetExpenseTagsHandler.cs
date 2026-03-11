using CobraBotPro.Application.ExpenseServices.GetExpenseTags.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetExpenseTags.RequestAndHandler;

public class GetExpenseTagsHandler(IExpenseTagRepository tagRepository)
    : IRequestHandler<GetExpenseTagsRequest, IEnumerable<GetExpenseTagsResponse>>
{
    public async Task<IEnumerable<GetExpenseTagsResponse>> Handle(GetExpenseTagsRequest request, CancellationToken cancellationToken)
    {
        IEnumerable<ExpenseTag> tags = await tagRepository.GetByUserAsync();

        return tags.Select(t => new GetExpenseTagsResponse
        {
            Id = t.Id,
            Name = t.Name,
            Color = t.Color,
        });
    }
}
