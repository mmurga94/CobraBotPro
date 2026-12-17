using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Application.BudgetServices.GetBudgetStatus.Models;
using CobraBotPro.Application.Common;
using CobraBotPro.Domain.Enums;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.GetBudgetStatus.RequestAndHandler;

public class GetBudgetStatusHandler(BudgetData budgetData) : IRequestHandler<GetBudgetStatusRequest, GetBudgetStatusResponse>
{
    public async Task<GetBudgetStatusResponse> Handle(GetBudgetStatusRequest request, CancellationToken cancellationToken)
    {
        var snapshot = await budgetData.GetAsync(PeruClock.Today);
        return Build(snapshot);
    }

    public static GetBudgetStatusResponse Build(BudgetSnapshot snapshot)
    {
        var periods = snapshot.Periods;
        return new GetBudgetStatusResponse
        {
            Today = periods.Today,
            WeekStart = periods.WeekStart,
            WeekEnd = periods.WeekEnd,
            MonthStart = periods.MonthStart,
            MonthEnd = periods.MonthEnd,
            DaysLeftInWeek = periods.DaysLeftInWeek,
            DaysLeftInMonth = periods.DaysLeftInMonth,
            Budgets = snapshot.Budgets.Select(s =>
            {
                var (available, period) = s.Available;
                var daysLeft = period == BudgetPeriod.Week ? periods.DaysLeftInWeek : periods.DaysLeftInMonth;
                return new BudgetStatusItem
                {
                    Id = s.Budget.Id,
                    Name = s.Name,
                    Icon = s.Icon,
                    Color = s.Color,
                    Kind = s.Budget.Kind,
                    IsPool = s.Budget.IsPool,
                    MonthAmount = s.Month.Amount,
                    MonthSpent = s.Month.Spent,
                    MonthRemaining = s.Month.Remaining,
                    WeeklyAmount = s.Week?.Amount,
                    WeekSpent = s.Week?.Spent,
                    WeekRemaining = s.Week?.Remaining,
                    HasUnknown = s.Month.HasUnknown || s.Week?.HasUnknown == true,
                    Available = available,
                    AvailablePeriod = period,
                    PerDay = available > 0 ? Math.Round(available / daysLeft, 2) : 0,
                    ThisMonth = View(s, s.Month, periods.MonthEnd, periods.Today, isShare: false),
                    ThisWeek = View(s, s.ThisWeek, s.Week is null ? periods.MonthWeekEnd : periods.WeekEnd, periods.Today, isShare: s.Week is null),
                };
            }).ToList(),
        };
    }

    private static BudgetPeriodView View(BudgetStatus status, BudgetUsage usage, DateOnly end, DateOnly today, bool isShare)
    {
        var available = Math.Min(usage.Remaining, status.Month.Remaining);
        return new BudgetPeriodView
        {
            Amount = usage.Amount,
            Spent = usage.Spent,
            Available = available,
            PerDay = available > 0 ? Math.Round(available / (end.DayNumber - today.DayNumber + 1), 2) : 0,
            End = end,
            IsShare = isShare,
            LimitedByMonth = status.Month.Remaining < usage.Remaining,
        };
    }
}
