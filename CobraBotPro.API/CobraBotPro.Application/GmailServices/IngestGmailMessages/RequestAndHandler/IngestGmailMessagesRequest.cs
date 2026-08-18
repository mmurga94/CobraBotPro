using MediatR;

namespace CobraBotPro.Application.GmailServices.IngestGmailMessages.RequestAndHandler;

/// <summary>
/// Procesa los correos nuevos de la cuenta conectada del usuario actual y devuelve cuántos
/// gastos pendientes se crearon. Lo disparan el webhook de Pub/Sub y el sync manual.
/// </summary>
public class IngestGmailMessagesRequest : IRequest<int>;
