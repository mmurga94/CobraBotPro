using CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.Models;
using MediatR;

namespace CobraBotPro.Application.EmailForwardingServices.RecordForwardingConfirmationOpened.RequestAndHandler;

/// <summary>
/// El usuario abrió el enlace con que Gmail pide confirmar el reenvío: la app deja de pedírselo sin esperar
/// al primer correo.
/// </summary>
public class RecordForwardingConfirmationOpenedRequest : IRequest<EmailForwardingResponse>;
