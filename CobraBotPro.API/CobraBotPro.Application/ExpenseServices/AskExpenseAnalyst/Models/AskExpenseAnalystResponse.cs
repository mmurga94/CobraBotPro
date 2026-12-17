namespace CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst.Models;

public class AskExpenseAnalystResponse
{
    /// <summary>"pending" (sigue pensando: la app vuelve a preguntar), "done" o "failed".</summary>
    public string Status { get; init; } = string.Empty;

    public string? Answer { get; init; }

    /// <summary>
    /// Preguntas que le quedan en el mes después de esta (la app avisa cuando quedan pocas). Al llegar al máximo
    /// la respuesta es "done" con el aviso en <see cref="Answer"/>: así lo muestran también las versiones de la
    /// app que no conocen este campo.
    /// </summary>
    public int? Remaining { get; init; }

    /// <summary>Con esta respuesta el analista cambió algún presupuesto (la app ofrece "Ver presupuestos").</summary>
    public bool BudgetsChanged { get; init; }
}
