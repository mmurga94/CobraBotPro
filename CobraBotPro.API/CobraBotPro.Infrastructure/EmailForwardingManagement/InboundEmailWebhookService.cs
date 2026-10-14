using CobraBotPro.Application.EmailForwardingServices.IngestForwardedEmail.RequestAndHandler;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.Logging;
using MimeKit;

namespace CobraBotPro.Infrastructure.EmailForwardingManagement;

public enum InboundEmailResult
{
    Processed,

    /// <summary>Ninguna dirección tiene ese token: el Worker rechaza el correo y el remitente recibe un rebote.</summary>
    UnknownRecipient,
}

/// <summary>
/// Procesa un correo que el Worker de Cloudflare recibió en <c>token@dominio</c>. Llega sin sesión: el
/// token del destinatario es lo único que identifica al usuario, así que se resuelve y se abre un scope manual.
/// </summary>
public class InboundEmailWebhookService(
    IEmailForwardingAddressRepository addressRepository,
    ICurrentUserService currentUserService,
    IMediator mediator,
    ILogger<InboundEmailWebhookService> logger)
{
    public async Task<InboundEmailResult> ProcessAsync(string recipient, Stream rawMessage, CancellationToken cancellationToken = default)
    {
        // Antes de leer el cuerpo: lo que llega a una dirección que no existe se rechaza sin parsearlo.
        var address = await addressRepository.GetByTokenAsync(EmailForwardingAddress.TokenOf(recipient));
        if (address is null)
        {
            logger.LogInformation("Correo para {Recipient}: no es la dirección de ningún usuario.", recipient);
            return InboundEmailResult.UnknownRecipient;
        }

        var message = InboundEmailReader.Read(await MimeMessage.LoadAsync(rawMessage, cancellationToken));

        using var scope = currentUserService.BeginUserScope(address.UserId);
        var created = await mediator.Send(new IngestForwardedEmailRequest { Message = message }, cancellationToken);

        logger.LogInformation("Correo reenviado del usuario {UserId} procesado: {Created} gasto(s) pendiente(s).",
            address.UserId, created);

        return InboundEmailResult.Processed;
    }
}
