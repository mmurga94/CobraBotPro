using CobraBotPro.Application.Common;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.DeleteExpenseCategory.RequestAndHandler;

public class DeleteExpenseCategoryHandler(IExpenseCategoryRepository categoryRepository)
    : IRequestHandler<DeleteExpenseCategoryRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DeleteExpenseCategoryRequest request, CancellationToken cancellationToken)
    {
        await categoryRepository.DeleteAsync(request.CategoryId);
        return CommandResponse.Success(Unit.Value);
    }
}
