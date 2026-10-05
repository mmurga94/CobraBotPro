using CobraBotPro.Application.ExpenseServices.GetExpenseTemplates.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetExpenseTemplates.RequestAndHandler;

public class GetExpenseTemplatesHandler(IExpenseTemplateRepository templateRepository)
    : IRequestHandler<GetExpenseTemplatesRequest, IEnumerable<GetExpenseTemplatesResponse>>
{
    public async Task<IEnumerable<GetExpenseTemplatesResponse>> Handle(GetExpenseTemplatesRequest request, CancellationToken cancellationToken)
    {
        IEnumerable<ExpenseTemplate> templates = await templateRepository.GetByUserAsync();

        return templates.Select(t => new GetExpenseTemplatesResponse
        {
            Id = t.Id,
            Description = t.Description,
            CategoryId = t.CategoryId,
            PaymentMethodId = t.PaymentMethodId,
        });
    }
}
