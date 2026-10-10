using MediatR;

namespace CobraBotPro.Application.UserSettingsServices.SetAiConsent.RequestAndHandler;

/// <summary>
/// El usuario aceptó (o quitó) que sus datos vayan a la IA. La app se lo pide antes de usarla por primera vez,
/// como exige Apple, y lo puede quitar desde el menú.
/// </summary>
public class SetAiConsentRequest : IRequest
{
    public required bool Accepted { get; init; }
}
