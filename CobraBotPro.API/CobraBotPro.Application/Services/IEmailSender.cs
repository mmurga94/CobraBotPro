namespace CobraBotPro.Application.Services;

/// <summary>Un correo que manda Cerdito. <paramref name="Text"/> es lo que ven los clientes que no muestran HTML.</summary>
public sealed record OutgoingEmail(string To, string Subject, string Html, string Text);

/// <summary>Manda correos desde Cerdito (Resend).</summary>
public interface IEmailSender
{
    /// <summary>Lanza si no se pudo mandar.</summary>
    Task SendAsync(OutgoingEmail email, CancellationToken cancellationToken = default);
}
