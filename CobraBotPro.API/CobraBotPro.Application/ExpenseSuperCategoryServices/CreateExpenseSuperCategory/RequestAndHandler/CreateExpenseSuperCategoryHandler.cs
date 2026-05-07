using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseSuperCategoryServices.CreateExpenseSuperCategory.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseSuperCategoryServices.CreateExpenseSuperCategory.RequestAndHandler;

public class CreateExpenseSuperCategoryHandler(IExpenseSuperCategoryRepository superCategoryRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateExpenseSuperCategoryRequest, CommandResponse<CreateExpenseSuperCategoryResponse>>
{
    public async Task<CommandResponse<CreateExpenseSuperCategoryResponse>> Handle(CreateExpenseSuperCategoryRequest request, CancellationToken cancellationToken)
    {
        ExpenseSuperCategory superCategory = ExpenseSuperCategory.Create(request.Name, request.Color, request.Icon);
        ExpenseSuperCategory created = await superCategoryRepository.CreateAsync(superCategory);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateExpenseSuperCategoryResponse { SuperCategoryId = created.Id });
    }
}
