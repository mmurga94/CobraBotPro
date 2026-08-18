using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.GmailServices.DisconnectGmail.RequestAndHandler;

public class DisconnectGmailRequest : IRequest<CommandResponse<Unit>>;
