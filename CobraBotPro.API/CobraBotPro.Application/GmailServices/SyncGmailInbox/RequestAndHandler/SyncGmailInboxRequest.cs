using MediatR;

namespace CobraBotPro.Application.GmailServices.SyncGmailInbox.RequestAndHandler;

/// <summary>Catch-up manual: renueva el watch si hace falta y procesa lo pendiente.</summary>
public class SyncGmailInboxRequest : IRequest<int>;
