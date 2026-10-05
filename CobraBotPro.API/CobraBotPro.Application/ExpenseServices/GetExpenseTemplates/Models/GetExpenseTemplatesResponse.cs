namespace CobraBotPro.Application.ExpenseServices.GetExpenseTemplates.Models;

public class GetExpenseTemplatesResponse
{
    public int Id { get; init; }
    public string Description { get; init; } = string.Empty;
    public int? CategoryId { get; init; }
    public int? PaymentMethodId { get; init; }
}
