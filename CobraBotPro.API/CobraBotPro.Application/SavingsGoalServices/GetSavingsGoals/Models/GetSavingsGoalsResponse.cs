namespace CobraBotPro.Application.SavingsGoalServices.GetSavingsGoals.Models;

public class GetSavingsGoalsResponse
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public decimal TargetAmount { get; init; }
    public decimal SavedAmount { get; init; }
    public DateTime? TargetDate { get; init; }
}
