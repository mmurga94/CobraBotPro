using CobraBotPro.Application.GmailServices.GetGmailConnectionStatus.Models;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.GmailServices.GetGmailConnectionStatus.RequestAndHandler;

public class GetGmailConnectionStatusHandler(IGmailConnectionRepository connectionRepository)
    : IRequestHandler<GetGmailConnectionStatusRequest, GmailConnectionStatusResponse>
{
    public async Task<GmailConnectionStatusResponse> Handle(GetGmailConnectionStatusRequest request, CancellationToken cancellationToken)
    {
        var connection = await connectionRepository.GetForCurrentUserAsync();

        if (connection is null || !connection.IsActive)
            return new GmailConnectionStatusResponse { Connected = false };

        return new GmailConnectionStatusResponse
        {
            Connected = true,
            EmailAddress = connection.EmailAddress,
            NeedsReconnect = connection.NeedsReconnect,
            ConnectedAt = connection.ConnectedAt,
        };
    }
}
