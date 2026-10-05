using System.ComponentModel;
using System.Globalization;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;

namespace CobraBotPro.Infrastructure.AgentManagement.Tools;

/// <summary>
/// Herramientas de solo lectura del analista de gastos: el modelo elige qué consultar y de qué período.
/// Las descripciones son lo que ve el modelo (ExpenseAnalystService las registra por nombre).
/// </summary>
public class ExpenseAnalystTools(ExpenseAnalystData data)
{
    [Description("Total gastado por mes y, dentro de cada mes, por categoría. Úsala para ver cómo le va al usuario, encontrar tendencias y comparar meses.")]
    public Task<string> GetMonthlySpending(
        [Description("Cuántos meses revisar contando el mes en curso (1 a 24). Para '¿cómo voy?' basta 1 o 2; para tendencias o metas grandes usa 6 a 12.")] int months)
        => data.GetMonthlySpendingAsync(months);

    [Description("Gastos que se repiten (misma descripción): cuántas veces y cuánto suman. Sirve para encontrar gastos hormiga como taxis, delivery o cafés.")]
    public Task<string> GetFrequentExpenses(
        [Description("Cuántos meses revisar contando el mes en curso (1 a 24).")] int months)
        => data.GetFrequentExpensesAsync(months);

    [Description("Gastos individuales de un período, de mayor a menor monto (máximo 30), con la cantidad y el total. Filtra por categoría o por texto de la descripción para ver el detalle de algo.")]
    public Task<string> GetExpenses(
        [Description("Fecha inicial, formato yyyy-MM-dd.")] string from,
        [Description("Fecha final inclusive, formato yyyy-MM-dd.")] string to,
        [Description("Nombre de una categoría del usuario (opcional).")] string? category = null,
        [Description("Texto a buscar en la descripción del gasto (opcional).")] string? search = null)
    {
        if (!TryParseDay(from, out var fromDate) || !TryParseDay(to, out var toDate))
            return Task.FromResult("Fechas inválidas: usa el formato yyyy-MM-dd.");

        return data.GetExpensesAsync(fromDate, toDate, category, search);
    }

    [Description("Presupuestos mensuales del usuario y cuánto lleva gastado de cada uno en el mes en curso.")]
    public Task<string> GetBudgets() => data.GetBudgetsAsync();

    [Description("Ingresos registrados por el usuario (sueldo, pagos esporádicos): total por mes y detalle. Úsala para saber cuánto le queda después de sus gastos, su capacidad de ahorro o si una meta es alcanzable.")]
    public Task<string> GetIncomes(
        [Description("Cuántos meses revisar contando el mes en curso (1 a 24). El sueldo del mes en curso puede no estar registrado todavía.")] int months)
        => data.GetIncomesAsync(months);

    private static bool TryParseDay(string value, out DateOnly date)
        => DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out date);
}
