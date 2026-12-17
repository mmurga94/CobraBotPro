namespace CobraBotPro.Domain.Enums;

/// <summary>
/// Fijo: se paga sí o sí (alquiler, una mensualidad). Variable: se puede pasar o no (comida afuera, taxis):
/// solo los variables tienen tope por semana y avisos al acercarse al límite.
/// </summary>
public enum BudgetKind
{
    Variable = 0,
    Fixed = 1,
}
