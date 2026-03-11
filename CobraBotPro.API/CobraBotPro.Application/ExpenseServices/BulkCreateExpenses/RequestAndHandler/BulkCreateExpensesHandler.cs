using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.BulkCreateExpenses.RequestAndHandler;

public class BulkCreateExpensesHandler(IExpenseRepository expenseRepository, IExpenseTagRepository tagRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<BulkCreateExpensesRequest, Unit>
{
    public async Task<Unit> Handle(BulkCreateExpensesRequest request, CancellationToken cancellationToken)
    {
        var allTagIds = request.Expenses.SelectMany(e => e.TagIds ?? []).Distinct().ToList();
        var tagsById = allTagIds.Count > 0
            ? (await tagRepository.GetByIdsAsync(allTagIds)).ToDictionary(t => t.Id)
            : [];

        foreach (var item in request.Expenses)
        {
            var currency = Enum.TryParse<Currency>(item.Currency, true, out var parsed) ? parsed : Currency.PEN;
            Expense expense = Expense.Create(item.Amount, item.Description, item.Date, item.CategoryId, currency, item.Detail);
            Expense created = await expenseRepository.CreateExpenseAsync(expense);
            foreach (var id in item.TagIds ?? [])
                if (tagsById.TryGetValue(id, out var tag)) created.Tags.Add(tag);
        }

        await unitOfWork.SaveChangesAsync();

        return Unit.Value;
    }
}
