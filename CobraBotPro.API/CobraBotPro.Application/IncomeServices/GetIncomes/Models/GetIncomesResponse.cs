namespace CobraBotPro.Application.IncomeServices.GetIncomes.Models;

public class GetIncomesResponse
{
    public int Id { get; init; }
    public string Description { get; init; } = string.Empty;
    public decimal Amount { get; init; }
    public DateTime Date { get; init; }
}
