using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.UpdateExpenseCategory.RequestAndHandler;

public class UpdateExpenseCategoryHandler(IExpenseCategoryRepository categoryRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateExpenseCategoryRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdateExpenseCategoryRequest request, CancellationToken cancellationToken)
    {
        ExpenseCategory? category = await categoryRepository.GetByIdAsync(request.Id);

        if (category is null)
            return CommandResponse.Failure<Unit>("Categoría no encontrada", ErrorType.NotFound);

        category.Update(request.Name, request.Color, request.Icon, request.SuperCategoryId);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
