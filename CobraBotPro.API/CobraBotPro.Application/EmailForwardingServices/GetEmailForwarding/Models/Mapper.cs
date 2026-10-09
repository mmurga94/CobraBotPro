using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.Models;

internal static class Mapper
{
    internal static EmailForwardingResponse ToResponse(
        this EmailForwardingAddress address, IEmailForwardingDomain domain, IEnumerable<string> senderDomains)
        => new()
        {
            Address = domain.AddressFor(address.Token),
            SenderFilter = string.Join(" OR ", senderDomains),
            LastEmailReceivedAt = address.LastEmailReceivedAt,
            PendingConfirmation = address.AwaitsConfirmation
                ? new ForwardingConfirmationResponse
                {
                    Code = address.ConfirmationCode,
                    Url = address.ConfirmationUrl,
                    RequestedBy = address.ConfirmationRequestedBy,
                    ReceivedAt = address.ConfirmationReceivedAt!.Value,
                    OpenedAt = address.ConfirmationOpened ? address.ConfirmationOpenedAt : null,
                }
                : null,
        };
}
