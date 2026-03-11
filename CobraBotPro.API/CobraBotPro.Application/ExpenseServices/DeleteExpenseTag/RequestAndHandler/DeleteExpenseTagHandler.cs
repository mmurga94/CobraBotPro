using CobraBotPro.Application.Common;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.DeleteExpenseTag.RequestAndHandler;

public class DeleteExpenseTagHandler(IExpenseTagRepository tagRepository)
    : IRequestHandler<DeleteExpenseTagRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DeleteExpenseTagRequest request, CancellationToken cancellationToken)
    {
        await tagRepository.DeleteAsync(request.TagId);
        return CommandResponse.Success(Unit.Value);
    }
}
