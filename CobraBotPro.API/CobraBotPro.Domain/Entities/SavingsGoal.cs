using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// Meta de ahorro del usuario (un carro, un depa, un viaje): cuánto necesita y cuánto lleva ahorrado,
/// en moneda local como los ingresos. Lo ahorrado lo actualiza el usuario a mano: la plata puede estar
/// en cualquier cuenta y la app no la ve.
/// </summary>
public class SavingsGoal : IHasUserId
{
    private SavingsGoal() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public string Name { get; private set; } = string.Empty;

    public decimal TargetAmount { get; private set; }

    public decimal SavedAmount { get; private set; }

    /// <summary>Para cuándo la quiere; sin fecha, el analista calcula en cuánto tiempo llega.</summary>
    public DateTime? TargetDate { get; private set; }

    public static SavingsGoal Create(string name, decimal targetAmount, decimal savedAmount, DateTime? targetDate)
        => new() { Name = name, TargetAmount = targetAmount, SavedAmount = savedAmount, TargetDate = targetDate };

    public void Update(string name, decimal targetAmount, decimal savedAmount, DateTime? targetDate)
    {
        Name = name;
        TargetAmount = targetAmount;
        SavedAmount = savedAmount;
        TargetDate = targetDate;
    }
}
