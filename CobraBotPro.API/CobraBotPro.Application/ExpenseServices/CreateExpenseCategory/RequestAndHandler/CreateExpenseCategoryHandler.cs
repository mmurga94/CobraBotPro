using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpenseCategory.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CreateExpenseCategory.RequestAndHandler;

public class CreateExpenseCategoryHandler(IExpenseCategoryRepository categoryRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateExpenseCategoryRequest, CommandResponse<CreateExpenseCategoryResponse>>
{
    public async Task<CommandResponse<CreateExpenseCategoryResponse>> Handle(CreateExpenseCategoryRequest request, CancellationToken cancellationToken)
    {
        ExpenseCategory category = ExpenseCategory.Create(request.Name, request.Color, request.Icon);
        ExpenseCategory created = await categoryRepository.CreateAsync(category);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateExpenseCategoryResponse { CategoryId = created.Id });
    }
}
