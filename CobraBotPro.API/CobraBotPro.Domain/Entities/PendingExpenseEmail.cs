using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// El correo del que salió un <see cref="PendingExpense"/>, para que el usuario lo vea tal cual si no recuerda
/// de qué fue el consumo. Va en su propia tabla para no cargar el cuerpo con la lista de pendientes, y se borra
/// cuando el consumo se confirma o se descarta: después no hace falta.
/// </summary>
public class PendingExpenseEmail : IHasUserId
{
    private PendingExpenseEmail() { }

    /// <summary>El id del pendiente: es la clave y la FK a la vez (uno a uno).</summary>
    public int PendingExpenseId { get; private set; }

    public Guid UserId { get; set; }

    public string From { get; private set; } = string.Empty;

    public string Subject { get; private set; } = string.Empty;

    public DateTime ReceivedAt { get; private set; }

    /// <summary>El cuerpo HTML original, si el correo lo trae. Es lo que se muestra.</summary>
    public string? Html { get; private set; }

    /// <summary>El cuerpo en texto (el que leen las plantillas): se muestra si no hay HTML.</summary>
    public string Text { get; private set; } = string.Empty;

    public static PendingExpenseEmail Create(string from, string subject, DateTime receivedAt, string? html, string text)
        => new()
        {
            From = from,
            Subject = subject,
            ReceivedAt = receivedAt,
            Html = html,
            Text = text,
        };
}
