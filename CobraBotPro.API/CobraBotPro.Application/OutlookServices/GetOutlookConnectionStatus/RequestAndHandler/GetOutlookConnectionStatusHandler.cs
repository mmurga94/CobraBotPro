using CobraBotPro.Application.OutlookServices.GetOutlookConnectionStatus.Models;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.OutlookServices.GetOutlookConnectionStatus.RequestAndHandler;

public class GetOutlookConnectionStatusHandler(IOutlookConnectionRepository connectionRepository)
    : IRequestHandler<GetOutlookConnectionStatusRequest, OutlookConnectionStatusResponse>
{
    public async Task<OutlookConnectionStatusResponse> Handle(GetOutlookConnectionStatusRequest request, CancellationToken cancellationToken)
    {
        var connection = await connectionRepository.GetForCurrentUserAsync();

        if (connection is null || !connection.IsActive)
            return new OutlookConnectionStatusResponse { Connected = false };

        return new OutlookConnectionStatusResponse
        {
            Connected = true,
            EmailAddress = connection.EmailAddress,
            NeedsReconnect = connection.NeedsReconnect,
            ConnectedAt = connection.ConnectedAt,
        };
    }
}
