namespace CobraBotPro.API.BudgetController.Dtos;

public class CreateBudgetDto
{
    public int CategoryId { get; init; }
    public decimal Amount { get; init; }
}
