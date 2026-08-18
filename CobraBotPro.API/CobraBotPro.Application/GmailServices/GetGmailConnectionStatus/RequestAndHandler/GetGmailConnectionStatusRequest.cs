using CobraBotPro.Application.GmailServices.GetGmailConnectionStatus.Models;
using MediatR;

namespace CobraBotPro.Application.GmailServices.GetGmailConnectionStatus.RequestAndHandler;

public class GetGmailConnectionStatusRequest : IRequest<GmailConnectionStatusResponse>;
