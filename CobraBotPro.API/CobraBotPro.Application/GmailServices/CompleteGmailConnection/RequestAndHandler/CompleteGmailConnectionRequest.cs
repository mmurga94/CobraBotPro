using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.GmailServices.CompleteGmailConnection.RequestAndHandler;

public class CompleteGmailConnectionRequest : IRequest<CommandResponse<Unit>>
{
    public string Code { get; init; } = string.Empty;
    public string State { get; init; } = string.Empty;
}
