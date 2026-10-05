using CobraBotPro.Application.ExpenseServices.CheckSpend.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CheckSpend.RequestAndHandler;

public class CheckSpendRequest : IRequest<CheckSpendResponse>
{
    /// <summary>Lo que quiere gastar, en sus palabras ("¿puedo ir a comer afuera hoy?").</summary>
    public string Question { get; init; } = string.Empty;
}
