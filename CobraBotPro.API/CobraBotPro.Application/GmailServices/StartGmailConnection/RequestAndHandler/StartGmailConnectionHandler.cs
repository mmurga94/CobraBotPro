using CobraBotPro.Application.GmailServices.StartGmailConnection.Models;
using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.GmailServices.StartGmailConnection.RequestAndHandler;

public class StartGmailConnectionHandler(
    IGoogleOAuthService googleOAuthService,
    IOAuthStateService oAuthStateService,
    ICurrentUserService currentUserService)
    : IRequestHandler<StartGmailConnectionRequest, StartGmailConnectionResponse>
{
    public Task<StartGmailConnectionResponse> Handle(StartGmailConnectionRequest request, CancellationToken cancellationToken)
    {
        var state = oAuthStateService.Create(currentUserService.GetCurrentUserId());

        return Task.FromResult(new StartGmailConnectionResponse
        {
            ConsentUrl = googleOAuthService.BuildConsentUrl(state),
        });
    }
}
