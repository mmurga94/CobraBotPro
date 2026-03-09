namespace CobraBotPro.Application.Services;

public interface IExpenseImageExtractorService
{
    Task<IEnumerable<ExtractedExpenseItem>> ExtractAsync(Stream imageStream, string contentType, string localCurrency = "PEN");
}

public record ExtractedExpenseItem(string Description, decimal Amount, DateTime Date, string Currency = "PEN");
