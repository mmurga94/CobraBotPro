using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SplitTemplateServices.GetSplitTemplates;

public record GetSplitTemplatesRequest : IRequest<IEnumerable<SplitTemplateResponse>>;

public record SplitTemplatePartResponse(int DebtorId, string DebtorName, decimal Amount);

public record SplitTemplateResponse(
    int Id,
    string Name,
    string? ConsumptionDescription,
    decimal MyAmount,
    IReadOnlyList<SplitTemplatePartResponse> Parts);

public class GetSplitTemplatesHandler(ISplitTemplateRepository templateRepository)
    : IRequestHandler<GetSplitTemplatesRequest, IEnumerable<SplitTemplateResponse>>
{
    public async Task<IEnumerable<SplitTemplateResponse>> Handle(
        GetSplitTemplatesRequest request,
        CancellationToken cancellationToken)
    {
        IEnumerable<SplitTemplate> templates = await templateRepository.GetAllAsync();

        return templates.Select(t => new SplitTemplateResponse(
            t.Id,
            t.Name,
            t.ConsumptionDescription,
            t.MyAmount,
            t.Parts
                .OrderBy(p => p.Id)
                .Select(p => new SplitTemplatePartResponse(p.DebtorId, p.Debtor?.Name ?? string.Empty, p.Amount))
                .ToList()));
    }
}
