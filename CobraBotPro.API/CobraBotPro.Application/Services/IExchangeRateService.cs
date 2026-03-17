namespace CobraBotPro.Application.Services;

public interface IExchangeRateService
{
    Task<decimal?> GetRateAsync(string fromCurrency, string toCurrency, DateTime date, CancellationToken ct = default);
}
