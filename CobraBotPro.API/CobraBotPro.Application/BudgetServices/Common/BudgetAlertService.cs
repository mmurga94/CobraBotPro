using CobraBotPro.Application.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Application.BudgetServices.Common;

/// <summary>
/// Después de guardar gastos, avisa con una push si un presupuesto variable de sus categorías llegó al 80 % o al
/// 100 % de la semana o del mes. Nunca lanza: un aviso que falla no puede tumbar el gasto que ya se guardó.
/// </summary>
public class BudgetAlertService(
    BudgetData budgetData,
    IBudgetAlertRepository alertRepository,
    IPushNotificationService pushNotificationService,
    ILogger<BudgetAlertService> logger)
{
    public async Task CheckAsync(IEnumerable<(DateTime Date, int? CategoryId)> savedExpenses, CancellationToken cancellationToken = default)
    {
        try
        {
            var periods = new BudgetPeriods(PeruClock.Today);
            // Misma fecha que muestra la app (la parte de fecha guardada). Los de otros meses o semanas no avisan.
            var changed = savedExpenses
                .Where(e => e.CategoryId.HasValue)
                .Select(e => (Date: DateOnly.FromDateTime(e.Date), CategoryId: e.CategoryId!.Value))
                .Where(e => periods.InMonth(e.Date) || periods.InWeek(e.Date))
                .ToList();
            if (changed.Count == 0) return;

            var snapshot = await budgetData.GetAsync(periods.Today);
            if (!snapshot.Budgets.Any(s => s.Budget.Kind == BudgetKind.Variable && changed.Any(c => s.CategoryIds.Contains(c.CategoryId))))
                return;

            var sent = (await alertRepository.GetForPeriodsAsync(periods.MonthStart, periods.WeekStart)).ToList();
            var decision = BudgetAlertRules.Decide(snapshot, changed, sent);

            var recorded = new List<BudgetAlertNotice>();
            foreach (var notice in decision.ToRecord)
            {
                var alert = BudgetAlert.Create(notice.Status.Budget.Id, notice.Period, notice.PeriodStart, notice.Level, DateTime.UtcNow);
                if (await alertRepository.TryAddAsync(alert)) recorded.Add(notice);
            }

            // Si otra request ya lo guardó (dos gastos a la vez), esa es la que avisa.
            var notices = decision.Notices.Where(recorded.Contains).ToList();
            if (notices.Count == 0) return;

            var (title, body) = BudgetAlertRules.Message(notices, snapshot.LocalCurrency);
            await pushNotificationService.SendToCurrentUserAsync(
                title,
                body,
                new { action = "budget-alert", budgetId = notices[0].Status.Budget.Id },
                cancellationToken: cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "No se pudieron revisar los avisos de presupuesto.");
        }
    }
}
