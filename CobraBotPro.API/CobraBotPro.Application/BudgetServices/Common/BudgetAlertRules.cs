using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Application.BudgetServices.Common;

/// <param name="Usage">Lo gastado contra el tope del período del aviso.</param>
public record BudgetAlertNotice(BudgetStatus Status, BudgetPeriod Period, DateOnly PeriodStart, int Level, BudgetUsage Usage);

/// <param name="Notices">Lo que se avisa: uno por presupuesto, el más grave.</param>
/// <param name="ToRecord">
/// Todo nivel alcanzado que no se había avisado (también el 80 % cuando se salta directo al 100 %, y el del otro
/// período del mismo presupuesto), para no avisarlo después.
/// </param>
public record BudgetAlertDecision(IReadOnlyList<BudgetAlertNotice> Notices, IReadOnlyList<BudgetAlertNotice> ToRecord);

/// <summary>
/// Cuándo avisar que un presupuesto variable se acerca al límite (80 %) o llegó (100 %), en la semana o en el mes.
/// Solo se miran los presupuestos de las categorías de los gastos que se acaban de guardar, en el período de esos
/// gastos: un gasto de taxi no avisa de regalos. Cada nivel se avisa una vez por período.
/// </summary>
public static class BudgetAlertRules
{
    public const int Warning = 80;
    public const int Limit = 100;

    public static int Level(BudgetUsage usage) => usage.Ratio >= 1 ? Limit : usage.Ratio >= 0.8m ? Warning : 0;

    public static BudgetAlertDecision Decide(
        BudgetSnapshot snapshot,
        IReadOnlyCollection<(DateOnly Date, int CategoryId)> changed,
        IReadOnlyCollection<BudgetAlert> alreadySent)
    {
        var periods = snapshot.Periods;
        var sent = alreadySent.Select(a => (a.BudgetId, a.Period, a.PeriodStart, a.Level)).ToHashSet();
        var notices = new List<BudgetAlertNotice>();
        var toRecord = new List<BudgetAlertNotice>();

        foreach (var status in snapshot.Budgets.Where(s => s.Budget.Kind == BudgetKind.Variable))
        {
            var dates = changed.Where(c => status.CategoryIds.Contains(c.CategoryId)).Select(c => c.Date).ToList();
            if (dates.Count == 0) continue;

            var candidates = new List<BudgetAlertNotice>();
            if (dates.Any(periods.InMonth))
                candidates.AddRange(Reached(status, BudgetPeriod.Month, periods.MonthStart, status.Month));
            if (status.Week is { } week && dates.Any(periods.InWeek))
                candidates.AddRange(Reached(status, BudgetPeriod.Week, periods.WeekStart, week));

            var pending = candidates.Where(c => !sent.Contains((status.Budget.Id, c.Period, c.PeriodStart, c.Level))).ToList();
            if (pending.Count == 0) continue;

            toRecord.AddRange(pending);
            // Lo más grave del presupuesto; a igual nivel, el mes (pasarse del mes pesa más que de una semana).
            var top = pending.Where(p => p.Level == Level(p.Usage))
                .OrderByDescending(p => p.Level)
                .ThenBy(p => p.Period == BudgetPeriod.Month ? 0 : 1)
                .FirstOrDefault();
            if (top is not null) notices.Add(top);
        }

        return new BudgetAlertDecision(
            notices.OrderByDescending(n => n.Level).ThenByDescending(n => n.Usage.Ratio).ToList(),
            toRecord);
    }

    /// <summary>Los niveles alcanzados en el período: al llegar al 100 % también cuenta el 80 %.</summary>
    private static IEnumerable<BudgetAlertNotice> Reached(BudgetStatus status, BudgetPeriod period, DateOnly start, BudgetUsage usage)
    {
        var level = Level(usage);
        if (level >= Warning) yield return new BudgetAlertNotice(status, period, start, Warning, usage);
        if (level >= Limit) yield return new BudgetAlertNotice(status, period, start, Limit, usage);
    }

    /// <summary>Un solo aviso aunque sean varios presupuestos: el primero entero y los demás en una línea.</summary>
    public static (string Title, string Body) Message(IReadOnlyList<BudgetAlertNotice> notices, string currency)
    {
        var first = notices[0];
        var (title, body) = Describe(first, currency);
        if (notices.Count > 1)
            body += $" También: {string.Join(", ", notices.Skip(1).Select(Short))}.";
        return (title, body);
    }

    private static (string Title, string Body) Describe(BudgetAlertNotice notice, string currency)
    {
        string Money(decimal amount) => AnalysisMoney.Format(amount, currency);
        var name = notice.Status.Name;
        var usage = notice.Usage;
        var isWeek = notice.Period == BudgetPeriod.Week;
        var until = isWeek ? "el lunes" : "fin de mes";

        if (notice.Level == Limit)
        {
            var over = usage.Spent > usage.Amount ? $": te pasaste por {Money(usage.Spent - usage.Amount)}" : string.Empty;
            return (
                isWeek ? $"Llegaste a tu límite de {name} de esta semana" : $"Llegaste a tu límite de {name} del mes",
                $"Llevas {Money(usage.Spent)} de {Money(usage.Amount)}{over}. Mejor no gastes más en {name} hasta {until}.");
        }

        return (
            $"{name}: ya usaste el {Percent(usage)} {(isWeek ? "de la semana" : "del mes")}",
            $"Te quedan {Money(usage.Remaining)} hasta {(isWeek ? "el domingo" : "fin de mes")}.");
    }

    private static string Short(BudgetAlertNotice notice)
        => notice.Level == Limit
            ? $"{notice.Status.Name} llegó a su límite {(notice.Period == BudgetPeriod.Week ? "de la semana" : "del mes")}"
            : $"{notice.Status.Name} va por el {Percent(notice.Usage)} {(notice.Period == BudgetPeriod.Week ? "de la semana" : "del mes")}";

    private static string Percent(BudgetUsage usage) => $"{Math.Floor(usage.Ratio * 100):0}%";
}
