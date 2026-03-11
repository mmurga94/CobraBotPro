using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpense.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CreateExpense.RequestAndHandler;

public class CreateExpenseHandler(IExpenseRepository expenseRepository, IExpenseTagRepository tagRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateExpenseRequest, CommandResponse<CreateExpenseResponse>>
{
    public async Task<CommandResponse<CreateExpenseResponse>> Handle(CreateExpenseRequest request, CancellationToken cancellationToken)
    {
        var currency = Enum.TryParse<Currency>(request.Currency, true, out var parsed) ? parsed : Currency.PEN;
        Expense expense = Expense.Create(request.Amount, request.Description, request.Date, request.CategoryId, currency, request.Detail);
        Expense created = await expenseRepository.CreateExpenseAsync(expense);

        if (request.TagIds.Any())
        {
            var tags = await tagRepository.GetByIdsAsync(request.TagIds);
            foreach (var tag in tags) created.Tags.Add(tag);
        }

        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateExpenseResponse { ExpenseId = created.Id });
    }
}
