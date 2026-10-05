namespace CobraBotPro.Application.ExpenseServices.CheckSpend.Models;

public class CheckSpendResponse
{
    /// <summary>"yes" (le alcanza), "limited" (sí, pero hasta <see cref="MaxAmount"/>) o "no".</summary>
    public string Verdict { get; init; } = string.Empty;

    /// <summary>Hasta cuánto puede gastar en eso, en moneda local.</summary>
    public decimal? MaxAmount { get; init; }

    public string Reason { get; init; } = string.Empty;
}
