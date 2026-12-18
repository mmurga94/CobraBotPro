using CobraBotPro.Application.ExpenseServices.Common;
using CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.Models;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.RequestAndHandler;

public class GetPendingExpensesHandler(
    IPendingExpenseRepository pendingExpenseRepository,
    IExpenseRepository expenseRepository)
    : IRequestHandler<GetPendingExpensesRequest, IEnumerable<GetPendingExpensesResponse>>
{
    public async Task<IEnumerable<GetPendingExpensesResponse>> Handle(GetPendingExpensesRequest request, CancellationToken cancellationToken)
    {
        var pending = (await pendingExpenseRepository.GetPendingAsync()).ToList();
        if (pending.Count == 0) return [];

        // Los duplicados se calculan al leer y no al ingerir el correo: así también se detecta el
        // gasto que el usuario registró después (p. ej. subiendo la foto del estado de cuenta). Solo se
        // avisa del duplicado exacto: los consumos del correo no muestran posibles duplicados.
        var existingExpenses = (await expenseRepository.GetExpensesByUserAsync(
            pending.Min(p => p.Date.Date).AddDays(-ExpenseDuplicateFinder.WindowDays),
            pending.Max(p => p.Date.Date).AddDays(ExpenseDuplicateFinder.WindowDays))).ToList();

        var withEmail = await pendingExpenseRepository.GetIdsWithEmailAsync(pending.Select(p => p.Id));

        return pending.Select(p => p.ToResponse(
            ExpenseDuplicateFinder.Find(existingExpenses, p.Description, p.Amount, p.Date, p.Currency.ToString()).IsDuplicate,
            withEmail.Contains(p.Id)));
    }
}
