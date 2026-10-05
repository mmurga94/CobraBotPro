namespace CobraBotPro.API.SavingsGoalController.Dtos;

public record SaveSavingsGoalDto(string Name, decimal TargetAmount, decimal SavedAmount, DateTime? TargetDate);
