using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.UpdateExpense.RequestAndHandler;

internal class UpdateExpenseHandler(IExpenseRepository expenseRepository, IExpenseTagRepository tagRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateExpenseRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdateExpenseRequest request, CancellationToken cancellationToken)
    {
        var expense = await expenseRepository.GetExpenseByIdAsync(request.ExpenseId);
        if (expense is null)
            return CommandResponse.Failure<Unit>("Gasto no encontrado.", ErrorType.NotFound);

        var currency = Enum.TryParse<Currency>(request.Currency, true, out var parsed) ? parsed : Currency.PEN;
        expense.Update(request.Amount, request.Description, request.Date, request.CategoryId, currency, request.Detail);

        expense.Tags.Clear();
        var tags = await tagRepository.GetByIdsAsync(request.TagIds);
        foreach (var tag in tags) expense.Tags.Add(tag);

        await unitOfWork.SaveChangesAsync();
        return CommandResponse.Success(Unit.Value);
    }
}
