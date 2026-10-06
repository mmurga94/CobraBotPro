using CobraBotPro.Application.ExpenseServices.Analysis;

namespace CobraBotPro.Application.ExpenseServices.GetSpendingComparison.Models;

/// <param name="Key">'cat:&lt;id&gt;', 'none' o 'super:&lt;id&gt;' (las filas del Resumen, con o sin super categorías).</param>
/// <param name="IsNew">Antes no había gasto y ahora sí: no hay porcentaje.</param>
public record GroupComparison(string Key, decimal Current, decimal Previous, decimal? Change, bool IsNew);

/// <summary>El mes o la semana del Resumen contra el anterior, cortados al mismo punto si está en curso.</summary>
public class GetSpendingComparisonResponse
{
    public required ComparisonRanges Ranges { get; init; }

    public decimal Current { get; init; }

    public decimal Previous { get; init; }

    public decimal? Change { get; init; }

    public bool IsNew { get; init; }

    public IReadOnlyList<GroupComparison> Groups { get; init; } = [];

    /// <summary>Solo en el mes en curso: cierre estimado.</summary>
    public decimal? Projection { get; init; }

    /// <summary>Solo en un mes ya cerrado: promedio de los meses con gastos de los 6 que terminan en él.</summary>
    public decimal? MonthlyAverage { get; init; }
}
