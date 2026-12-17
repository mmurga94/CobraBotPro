using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// Aviso de presupuesto ya mandado (llegó al 80 % o al 100 % de la semana o del mes): cada nivel se avisa una
/// sola vez por período, aunque después se borre o se edite un gasto y vuelva a cruzarlo.
/// </summary>
public class BudgetAlert : IHasUserId
{
    private BudgetAlert() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public int BudgetId { get; private set; }

    public BudgetPeriod Period { get; private set; }

    /// <summary>El lunes de la semana o el primer día del mes.</summary>
    public DateOnly PeriodStart { get; private set; }

    /// <summary>80 o 100.</summary>
    public int Level { get; private set; }

    public DateTime SentAt { get; private set; }

    public static BudgetAlert Create(int budgetId, BudgetPeriod period, DateOnly periodStart, int level, DateTime sentAt)
        => new() { BudgetId = budgetId, Period = period, PeriodStart = periodStart, Level = level, SentAt = sentAt };
}
