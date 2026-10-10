using CobraBotPro.Domain.Entities;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.OutlookServices;

public class OutlookConnectionTests
{
    [Fact]
    public void ReconnectAfterLosingAccess_RecoversWhatArrivedMeanwhile()
    {
        var connection = OutlookConnection.Create("yo@hotmail.com", "token-viejo");
        var lastSync = DateTime.UtcNow.AddHours(-5);
        connection.MarkSynced(lastSync);
        connection.MarkNeedsReconnect();

        connection.Reconnect("yo@hotmail.com", "token-nuevo");

        connection.LastSyncedAt.Should().Be(lastSync);
        connection.NeedsReconnect.Should().BeFalse();
        connection.EncryptedRefreshToken.Should().Be("token-nuevo");
    }

    [Fact]
    public void ReconnectAfterDisconnecting_StartsFromNow()
    {
        var connection = OutlookConnection.Create("yo@hotmail.com", "token-viejo");
        connection.MarkSynced(DateTime.UtcNow.AddDays(-20));
        connection.Deactivate();

        connection.Reconnect("yo@hotmail.com", "token-nuevo");

        connection.IsActive.Should().BeTrue();
        connection.LastSyncedAt.Should().BeCloseTo(DateTime.UtcNow, TimeSpan.FromSeconds(5));
    }

    [Fact]
    public void Disconnecting_ForgetsTheTokenAndTheSubscription()
    {
        var connection = OutlookConnection.Create("yo@hotmail.com", "token");
        connection.UpdateSubscription("sub-1", DateTime.UtcNow.AddDays(7));

        connection.Deactivate();

        connection.IsActive.Should().BeFalse();
        connection.EncryptedRefreshToken.Should().BeEmpty();
        connection.SubscriptionId.Should().BeNull();
        connection.SubscriptionExpiration.Should().BeNull();
    }
}
