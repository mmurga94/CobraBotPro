using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.OutlookServices.DisconnectOutlook.RequestAndHandler;

public class DisconnectOutlookRequest : IRequest<CommandResponse<Unit>>;
