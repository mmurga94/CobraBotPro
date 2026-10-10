namespace CobraBotPro.Application.Services;

public record OutlookSubscription(string Id, DateTime Expiration);

/// <summary>
/// Lo justo para decidir si un correo es de un banco sin bajar su contenido. <paramref name="Id"/> es el id
/// del correo en Graph; <paramref name="InternetMessageId"/>, su Message-ID sin los &lt;&gt;, que es como se
/// guarda en <see cref="EmailMessage.Id"/>.
/// </summary>
public record OutlookMessageHeader(string Id, string From, string? InternetMessageId);

/// <summary>Correo de Outlook a través de Microsoft Graph.</summary>
public interface IOutlookMailService
{
    /// <summary>Dirección del buzón conectado, para mostrársela al usuario.</summary>
    Task<string> GetEmailAddressAsync(string accessToken, CancellationToken cancellationToken = default);

    /// <summary>Suscribe nuestro webhook a los correos nuevos de todas las carpetas del buzón.</summary>
    Task<OutlookSubscription> CreateSubscriptionAsync(string accessToken, CancellationToken cancellationToken = default);

    /// <summary>
    /// Extiende la suscripción, y como va con un access token recién pedido, también la vuelve a autorizar.
    /// Devuelve null si Graph ya la borró: hay que crear otra.
    /// </summary>
    Task<OutlookSubscription?> RenewSubscriptionAsync(string accessToken, string subscriptionId, CancellationToken cancellationToken = default);

    Task DeleteSubscriptionAsync(string accessToken, string subscriptionId, CancellationToken cancellationToken = default);

    /// <summary>Null si el correo ya no existe, p. ej. el usuario lo borró antes de que lo procesáramos.</summary>
    Task<OutlookMessageHeader?> GetMessageHeaderAsync(string accessToken, string messageId, CancellationToken cancellationToken = default);

    /// <summary>
    /// Correos recibidos desde <paramref name="since"/> en cualquier carpeta, del más nuevo al más viejo y con
    /// un tope. Recupera los que no llegaron a notificarse.
    /// </summary>
    Task<IReadOnlyList<OutlookMessageHeader>> ListMessagesReceivedSinceAsync(string accessToken, DateTime since, CancellationToken cancellationToken = default);

    /// <summary>
    /// El correo completo, leído desde su MIME igual que un correo reenviado. Null si ya no existe.
    /// </summary>
    Task<EmailMessage?> GetMessageAsync(string accessToken, string messageId, CancellationToken cancellationToken = default);
}
