using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.OutlookServices.CompleteOutlookConnection.RequestAndHandler;

public class CompleteOutlookConnectionRequest : IRequest<CommandResponse<Unit>>
{
    public string Code { get; init; } = string.Empty;
    public string State { get; init; } = string.Empty;
}
