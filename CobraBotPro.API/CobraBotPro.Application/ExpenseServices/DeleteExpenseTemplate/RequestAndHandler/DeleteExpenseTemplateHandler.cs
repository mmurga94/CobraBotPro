using CobraBotPro.Application.Common;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.DeleteExpenseTemplate.RequestAndHandler;

public class DeleteExpenseTemplateHandler(IExpenseTemplateRepository templateRepository)
    : IRequestHandler<DeleteExpenseTemplateRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DeleteExpenseTemplateRequest request, CancellationToken cancellationToken)
    {
        await templateRepository.DeleteAsync(request.TemplateId);
        return CommandResponse.Success(Unit.Value);
    }
}
