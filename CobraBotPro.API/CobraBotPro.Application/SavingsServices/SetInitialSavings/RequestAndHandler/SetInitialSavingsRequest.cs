using MediatR;

namespace CobraBotPro.Application.SavingsServices.SetInitialSavings.RequestAndHandler;

public class SetInitialSavingsRequest : IRequest
{
    /// <summary>Lo que tenía ahorrado al empezar a contar, en moneda local.</summary>
    public decimal Amount { get; init; }

    /// <summary>Desde esta fecha (incluida) se suman los ingresos y se restan los gastos.</summary>
    public DateTime StartDate { get; init; }
}
