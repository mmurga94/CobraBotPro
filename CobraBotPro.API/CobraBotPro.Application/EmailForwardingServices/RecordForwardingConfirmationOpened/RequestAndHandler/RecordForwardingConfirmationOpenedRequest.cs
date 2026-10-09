using CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.Models;
using MediatR;

namespace CobraBotPro.Application.EmailForwardingServices.RecordForwardingConfirmationOpened.RequestAndHandler;

/// <summary>
/// El usuario abrió el enlace con que Gmail pide confirmar el reenvío: la app pliega el aviso sin esperar al
/// primer correo, y lo puede volver a abrir si no llegó a confirmar.
/// </summary>
public class RecordForwardingConfirmationOpenedRequest : IRequest<EmailForwardingResponse>;
