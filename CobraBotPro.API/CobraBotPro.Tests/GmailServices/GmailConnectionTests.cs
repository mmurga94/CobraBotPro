using CobraBotPro.Domain.Entities;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.GmailServices;

public class GmailConnectionTests
{
    [Fact]
    public void Disconnecting_ForgetsTheToken()
    {
        var connection = GmailConnection.Create("yo@gmail.com", "token-cifrado");

        connection.Deactivate();

        connection.IsActive.Should().BeFalse();
        connection.EncryptedRefreshToken.Should().BeEmpty();
    }
}
