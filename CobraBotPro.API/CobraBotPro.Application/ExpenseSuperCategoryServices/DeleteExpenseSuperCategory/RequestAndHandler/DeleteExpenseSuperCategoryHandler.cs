using CobraBotPro.Application.Common;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseSuperCategoryServices.DeleteExpenseSuperCategory.RequestAndHandler;

public class DeleteExpenseSuperCategoryHandler(IExpenseSuperCategoryRepository superCategoryRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<DeleteExpenseSuperCategoryRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DeleteExpenseSuperCategoryRequest request, CancellationToken cancellationToken)
    {
        await superCategoryRepository.DeleteAsync(request.SuperCategoryId);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
