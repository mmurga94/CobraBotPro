namespace CobraBotPro.API.ExpenseTemplateController.Dtos;

public class CreateExpenseTemplateDto
{
    public required string Description { get; init; }
    public int? CategoryId { get; init; }
    public int? PaymentMethodId { get; init; }
}
