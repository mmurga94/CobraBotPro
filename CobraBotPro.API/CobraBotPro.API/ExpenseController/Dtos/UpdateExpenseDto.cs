namespace CobraBotPro.API.ExpenseController.Dtos;

public record UpdateExpenseDto(decimal Amount, string Description, DateTime Date, int? CategoryId, string Currency = "PEN", string? Detail = null, IEnumerable<int>? TagIds = null, int? PaymentMethodId = null);
