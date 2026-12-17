using System.ComponentModel;
using System.Globalization;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;

namespace CobraBotPro.Infrastructure.AgentManagement.Tools;

/// <summary>
/// Herramientas del analista de gastos: el modelo elige qué consultar y de qué período, y cambia los presupuestos
/// cuando el usuario se lo pide (<see cref="AnalystBudgetActions"/>). Las descripciones son lo que ve el modelo
/// (ExpenseAnalystService las registra por nombre).
/// </summary>
public class ExpenseAnalystTools(ExpenseAnalystData data, AnalystBudgetActions budgetActions)
{
    /// <summary>En esta pregunta se cambió algún presupuesto.</summary>
    public bool BudgetsChanged => budgetActions.Changed;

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

    [Description("Crea o cambia el presupuesto de cada mes de una categoría, una super categoría o un fondo compartido que ya existe: el monto, si es fijo o variable y el tope semanal. Lo que no mandes queda como está. Úsala SOLO si el usuario te pidió en su último mensaje aplicar el cambio.")]
    public Task<string> SetBudget(
        [Description("Nombre de la categoría, super categoría o fondo compartido, como aparece en el contexto o en get_budgets.")] string target,
        [Description("Monto de cada mes en moneda local. Obligatorio para crear uno nuevo; omítelo para cambiar solo el tipo o el tope semanal. Para mover plata solo este mes usa move_budget.")] decimal? monthlyAmount = null,
        [Description("\"variable\" (se puede recortar; avisa al 80% y al 100%) o \"fijo\" (se paga sí o sí, como el alquiler). Omítelo para no cambiarlo; al crear queda variable.")] string? kind = null,
        [Description("Tope por semana (lunes a domingo) en moneda local, solo para los variables. 0 lo quita; omítelo para no cambiarlo.")] decimal? weeklyAmount = null,
        [Description("Solo si el nombre es a la vez categoría y super categoría (o fondo): \"categoria\", \"super categoria\" o \"fondo\".")] string? scope = null)
        => budgetActions.SetBudgetAsync(target, monthlyAmount, kind, weeklyAmount, scope);

    [Description("Crea un fondo compartido (varias categorías del mismo grupo que gastan de un solo monto, como comida afuera y salidas) o cambia uno existente con ese nombre: sus categorías, monto, tipo o tope semanal. Las categorías que tenían su propio presupuesto lo pierden y pasan a gastar del fondo. Úsala SOLO si el usuario te pidió en su último mensaje aplicar el cambio.")]
    public Task<string> SetSharedBudget(
        [Description("Nombre del fondo, p. ej. \"Comida y salidas\". Si ya existe un fondo con ese nombre, se cambia ese.")] string name,
        [Description("Nombres de sus categorías, como aparecen en el contexto. Obligatorio para crear; al cambiar, omítelo para dejar las que tiene.")] string[]? categories = null,
        [Description("Monto de cada mes en moneda local. Obligatorio para crear.")] decimal? monthlyAmount = null,
        [Description("\"variable\" o \"fijo\". Omítelo para no cambiarlo; al crear queda variable.")] string? kind = null,
        [Description("Tope por semana en moneda local, solo para los variables. 0 lo quita; omítelo para no cambiarlo.")] decimal? weeklyAmount = null)
        => budgetActions.SetSharedBudgetAsync(name, categories, monthlyAmount, kind, weeklyAmount);

    [Description("Quita un presupuesto (de categoría, super categoría o fondo compartido). El de una super categoría es solo el total del grupo: los de sus categorías quedan. Úsala SOLO si el usuario te pidió en su último mensaje quitarlo.")]
    public Task<string> DeleteBudget(
        [Description("Nombre de la categoría, super categoría o fondo compartido.")] string target,
        [Description("Solo si el nombre es a la vez categoría y super categoría (o fondo): \"categoria\", \"super categoria\" o \"fondo\".")] string? scope = null)
        => budgetActions.DeleteBudgetAsync(target, scope);

    [Description("Mueve plata de un presupuesto a otro solo por el mes en curso (p. ej. este mes pasa S/ 50 de Taxis a Comida); el mes siguiente cada uno vuelve a su monto. Para cambiarlo todos los meses usa set_budget. Úsala SOLO si el usuario te pidió en su último mensaje aplicar el cambio.")]
    public Task<string> MoveBudget(
        [Description("Nombre del presupuesto del que sale la plata.")] string from,
        [Description("Nombre del presupuesto al que va.")] string to,
        [Description("Monto en moneda local.")] decimal amount)
        => budgetActions.MoveBudgetAsync(from, to, amount);

    [Description("Ingresos registrados por el usuario (sueldo, pagos esporádicos): total por mes y detalle. Úsala para saber cuánto le queda después de sus gastos, su capacidad de ahorro o si una meta es alcanzable.")]
    public Task<string> GetIncomes(
        [Description("Cuántos meses revisar contando el mes en curso (1 a 24). El sueldo del mes en curso puede no estar registrado todavía.")] int months)
        => data.GetIncomesAsync(months);

    [Description("Ahorro del usuario: cuánto tiene ahorrado en total (su ahorro inicial más ingresos menos gastos, y el neto de cada mes) y sus metas de ahorro (un carro, un depa, un viaje) con lo que lleva, lo que le falta y cuánto ahorrar por mes para llegar a la fecha.")]
    public Task<string> GetSavings() => data.GetSavingsAsync();

    private static bool TryParseDay(string value, out DateOnly date)
        => DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out date);
}
