using CobraBotPro.Application.OutlookServices.StartOutlookConnection.Models;
using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.OutlookServices.StartOutlookConnection.RequestAndHandler;

public class StartOutlookConnectionHandler(
    IMicrosoftOAuthService oAuthService,
    IOAuthStateService oAuthStateService,
    ICurrentUserService currentUserService)
    : IRequestHandler<StartOutlookConnectionRequest, StartOutlookConnectionResponse>
{
    public Task<StartOutlookConnectionResponse> Handle(StartOutlookConnectionRequest request, CancellationToken cancellationToken)
    {
        var state = oAuthStateService.Create(currentUserService.GetCurrentUserId());

        return Task.FromResult(new StartOutlookConnectionResponse
        {
            ConsentUrl = oAuthService.BuildConsentUrl(state),
        });
    }
}
