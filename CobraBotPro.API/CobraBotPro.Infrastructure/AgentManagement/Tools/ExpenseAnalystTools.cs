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

    [Description("Gastos que se repiten (misma descripción): cuántas veces, en cuántos meses, cuánto suman y si el monto es fijo. Sirve para encontrar gastos hormiga y cargos recurrentes que se pierden de vista, como suscripciones.")]
    public Task<string> GetFrequentExpenses(
        [Description("Cuántos meses revisar contando el mes en curso (1 a 24).")] int months)
        => data.GetFrequentExpensesAsync(months);

    [Description("Gastos individuales de un período, de mayor a menor monto (máximo 30), con la cantidad y el total. Filtra por categoría, por medio de pago o por texto de la descripción para ver el detalle de algo.")]
    public Task<string> GetExpenses(
        [Description("Fecha inicial, formato yyyy-MM-dd.")] string from,
        [Description("Fecha final inclusive, formato yyyy-MM-dd.")] string to,
        [Description("Nombre de una categoría del usuario (opcional).")] string? category = null,
        [Description("Texto a buscar en la descripción del gasto (opcional).")] string? search = null,
        [Description("Nombre de un medio de pago del usuario, como aparece en el contexto (opcional).")] string? paymentMethod = null)
    {
        if (!TryParseDay(from, out var fromDate) || !TryParseDay(to, out var toDate))
            return Task.FromResult("Fechas inválidas: usa el formato yyyy-MM-dd.");

        return data.GetExpensesAsync(fromDate, toDate, category, search, paymentMethod);
    }

    [Description("Total gastado con cada medio de pago (cada tarjeta, efectivo, Yape...) en un período, con la cantidad de gastos. Úsala para preguntas como '¿cuánto llevo en la Visa este mes?' o '¿cuánto gasto con tarjeta de crédito?'.")]
    public Task<string> GetSpendingByPaymentMethod(
        [Description("Fecha inicial, formato yyyy-MM-dd. Para una tarjeta de crédito, el día siguiente a su fecha de corte si la sabes.")] string from,
        [Description("Fecha final inclusive, formato yyyy-MM-dd.")] string to)
    {
        if (!TryParseDay(from, out var fromDate) || !TryParseDay(to, out var toDate))
            return Task.FromResult("Fechas inválidas: usa el formato yyyy-MM-dd.");

        return data.GetSpendingByPaymentMethodAsync(fromDate, toDate);
    }

    [Description("Hábitos de gasto de un período: gasto por día de la semana, entre semana contra fin de semana y, por categoría, cada cuántos días se repite, ticket promedio, gasto por semana y comercios que se repiten. Úsala cuando la pregunta tenga que ver con hábitos, con dónde recortar o con reglas concretas (topes semanales, veces por semana).")]
    public Task<string> GetSpendingPatterns(
        [Description("Fecha inicial, formato yyyy-MM-dd. Para un mes, su primer día; para hábitos generales, 2 o 3 meses atrás.")] string from,
        [Description("Fecha final inclusive, formato yyyy-MM-dd.")] string to,
        [Description("Nombre de una categoría del usuario para analizar solo esa (opcional).")] string? category = null)
    {
        if (!TryParseDay(from, out var fromDate) || !TryParseDay(to, out var toDate))
            return Task.FromResult("Fechas inválidas: usa el formato yyyy-MM-dd.");

        return data.GetSpendingPatternsAsync(fromDate, toDate, category);
    }

    [Description("Presupuestos del usuario: cuánto lleva gastado de cada uno en el mes en curso y, si tiene tope semanal, en la semana; si es fijo (lo paga sí o sí) o variable (se puede recortar), los fondos compartidos entre varias categorías y lo que se movió entre partidas este mes.")]
    public Task<string> GetBudgets() => data.GetBudgetsAsync();

    [Description("Ingresos registrados por el usuario (sueldo, pagos esporádicos): total por mes y detalle. Úsala para saber cuánto le queda después de sus gastos, su capacidad de ahorro o si una meta es alcanzable.")]
    public Task<string> GetIncomes(
        [Description("Cuántos meses revisar contando el mes en curso (1 a 24). El sueldo del mes en curso puede no estar registrado todavía.")] int months)
        => data.GetIncomesAsync(months);

    [Description("Ahorro del usuario: cuánto tiene ahorrado en total (su ahorro inicial más ingresos menos gastos, y el neto de cada mes) y sus metas de ahorro (un carro, un depa, un viaje) con lo que lleva, lo que le falta y cuánto ahorrar por mes para llegar a la fecha.")]
    public Task<string> GetSavings() => data.GetSavingsAsync();

    private static bool TryParseDay(string value, out DateOnly date)
        => DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out date);
}
