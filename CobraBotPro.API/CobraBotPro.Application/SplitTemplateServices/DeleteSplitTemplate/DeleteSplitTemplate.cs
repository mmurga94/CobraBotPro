using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SplitTemplateServices.DeleteSplitTemplate;

public record DeleteSplitTemplateRequest(int Id) : IRequest;

/// <summary>Las deudas que se anotaron con ella no cambian.</summary>
public class DeleteSplitTemplateHandler(ISplitTemplateRepository templateRepository)
    : IRequestHandler<DeleteSplitTemplateRequest>
{
    public Task Handle(DeleteSplitTemplateRequest request, CancellationToken cancellationToken)
        => templateRepository.DeleteAsync(request.Id);
}
