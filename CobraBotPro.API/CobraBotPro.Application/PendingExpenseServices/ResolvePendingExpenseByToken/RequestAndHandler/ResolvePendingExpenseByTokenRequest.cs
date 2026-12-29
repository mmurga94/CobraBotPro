using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.PendingExpenseServices.ResolvePendingExpenseByToken.RequestAndHandler;

/// <summary>
/// "Guardar" o "Descartar" desde la notificación, sin sesión: el <see cref="Token"/> que trajo dice de quién es y qué
/// consumo. Guardar usa la categoría sugerida y los datos del correo, sin cambios.
/// </summary>
public class ResolvePendingExpenseByTokenRequest : IRequest<CommandResponse<Unit>>
{
    public required string Token { get; init; }

    /// <summary>true: descartarlo. false: guardarlo como gasto.</summary>
    public bool Discard { get; init; }
}
