using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Application.ExpenseServices.Common;

/// <summary>
/// Detecta si un gasto por importar ya está registrado. Lo comparten la importación por foto y la
/// revisión de los consumos detectados en el correo, para que ambos avisen igual:
/// - Duplicado: misma descripción, monto, moneda y fecha.
/// - Posible duplicado: mismo monto y moneda a <see cref="WindowDays"/> días o menos, con otra
///   descripción o fecha (p. ej. el banco la escribe distinto que el usuario). Solo lo usa la
///   importación por foto: los consumos del correo avisan únicamente del duplicado exacto.
/// </summary>
public static class ExpenseDuplicateFinder
{
    /// <summary>Días alrededor de la fecha del gasto en los que se buscan posibles duplicados.</summary>
    public const int WindowDays = 2;

    /// <param name="existingExpenses">Gastos del usuario que cubran la fecha ± <see cref="WindowDays"/>.</param>
    public static ExpenseDuplicateMatch Find(
        IEnumerable<Expense> existingExpenses, string description, decimal amount, DateTime date, string currency)
    {
        var sameAmountNearby = existingExpenses
            .Where(e => e.Amount == amount &&
                        string.Equals(e.Currency.ToString(), currency, StringComparison.OrdinalIgnoreCase) &&
                        Math.Abs((e.Date.Date - date.Date).TotalDays) <= WindowDays)
            .OrderBy(e => Math.Abs((e.Date.Date - date.Date).TotalDays))
            .ToList();

        var isDuplicate = sameAmountNearby.Any(e =>
            e.Date.Date == date.Date &&
            string.Equals(e.Description.Trim(), description.Trim(), StringComparison.OrdinalIgnoreCase));

        return new ExpenseDuplicateMatch(isDuplicate, isDuplicate ? null : sameAmountNearby.FirstOrDefault());
    }
}

public record ExpenseDuplicateMatch(bool IsDuplicate, Expense? PosibleDuplicate);
