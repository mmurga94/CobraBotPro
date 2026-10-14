using CobraBotPro.Domain.Entities;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.EmailForwardingServices;

public class EmailForwardingAddressTests
{
    [Fact]
    public void Create_GivesEachUserAShortTokenOfLettersAndNumbersWithoutLookalikes()
    {
        var tokens = Enumerable.Range(0, 50).Select(_ => EmailForwardingAddress.Create().Token).ToList();

        tokens.Should().OnlyHaveUniqueItems();
        tokens.Should().AllSatisfy(t => t.Should().MatchRegex("^[a-km-np-z][2-9][a-km-np-z][2-9]-[a-km-np-z][2-9][a-km-np-z][2-9]$"));
    }

    [Theory]
    [InlineData("k7m2-x9p4@gastos.ejemplo.com", "k7m2-x9p4")]
    [InlineData("K7M2-X9P4@Gastos.Ejemplo.com", "k7m2-x9p4")]
    [InlineData("k7m2x9p4@gastos.ejemplo.com", "k7m2-x9p4")]
    // Las de antes, de 12 letras y números sin guion, siguen igual.
    [InlineData("abcdefghijk2@gastos.ejemplo.com", "abcdefghijk2")]
    public void TokenOf_ReadsTheAddressAsTheUserTypedIt(string recipient, string token)
        => EmailForwardingAddress.TokenOf(recipient).Should().Be(token);

    [Fact]
    public void Regenerate_ReplacesTheTokenAndForgetsTheOldSetup()
    {
        var address = EmailForwardingAddress.Create();
        var oldToken = address.Token;
        address.RecordConfirmation("593872831", "https://mail-settings.google.com/mail/vf-x", "yo@gmail.com");
        address.RecordConfirmationOpened();
        address.RecordEmailReceived();

        address.Regenerate();

        address.Token.Should().NotBe(oldToken);
        address.LastEmailReceivedAt.Should().BeNull();
        address.ConfirmationCode.Should().BeNull();
        address.ConfirmationOpenedAt.Should().BeNull();
        address.AwaitsConfirmation.Should().BeFalse();
    }

    [Fact]
    public void ConfirmationOpened_UntilGmailAsksAgain()
    {
        var address = EmailForwardingAddress.Create();
        address.RecordConfirmation(null, "https://mail-settings.google.com/mail/vf-x", "yo@gmail.com");
        address.ConfirmationOpened.Should().BeFalse();

        Thread.Sleep(5);
        address.RecordConfirmationOpened();
        address.ConfirmationOpened.Should().BeTrue();
        // Abrir el enlace no prueba que confirmó: el pedido sigue pendiente y la app solo lo pliega.
        address.AwaitsConfirmation.Should().BeTrue();

        // El usuario le dio a "Volver a enviar" en Gmail: llega otro pedido, que todavía no abrió.
        Thread.Sleep(5);
        address.RecordConfirmation(null, "https://mail-settings.google.com/mail/vf-y", "yo@gmail.com");
        address.ConfirmationOpened.Should().BeFalse();
    }

    [Fact]
    public void AwaitsConfirmation_UntilAnEmailArrivesAfterTheCode()
    {
        var address = EmailForwardingAddress.Create();
        address.AwaitsConfirmation.Should().BeFalse();

        address.RecordConfirmation("593872831", "https://mail-settings.google.com/mail/vf-x", "yo@gmail.com");
        address.AwaitsConfirmation.Should().BeTrue();

        Thread.Sleep(5);
        address.RecordEmailReceived();
        address.AwaitsConfirmation.Should().BeFalse();

        // Otra cuenta pide reenviar a la misma dirección.
        Thread.Sleep(5);
        address.RecordConfirmation("48213907", "https://mail-settings.google.com/mail/vf-y", "trabajo@gmail.com");
        address.AwaitsConfirmation.Should().BeTrue();
    }
}
