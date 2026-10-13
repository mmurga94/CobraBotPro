using System.Text.Json;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Infrastructure.NotificationManagement;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.NotificationManagement;

public class ExpoPushMessagesTests
{
    private static JsonElement[] Build(bool presentedByApp, params DeviceToken[] tokens)
    {
        var messages = ExpoPushNotificationService.BuildMessages(
            tokens,
            "Nuevo consumo",
            "S/ 8.00 en Taxi. Asígnale una categoría.",
            new { action = "review-pending", pendingExpenseId = 42 },
            badge: 3,
            categoryId: "pendingUncategorized",
            presentedByApp);

        // Igual que lo serializa PostAsJsonAsync al mandarlo a Expo.
        return JsonSerializer.SerializeToElement(messages, JsonSerializerOptions.Web).EnumerateArray().ToArray();
    }

    [Fact]
    public void Android_PresentedByApp_ShouldBeSilentWithEverythingInData()
    {
        var message = Build(presentedByApp: true, DeviceToken.Create("ExponentPushToken[android]", DevicePlatform.Android))[0];

        // Sin estos campos Expo la manda como mensaje de datos: llega a la app aunque esté cerrada.
        message.TryGetProperty("title", out _).Should().BeFalse();
        message.TryGetProperty("body", out _).Should().BeFalse();
        message.TryGetProperty("channelId", out _).Should().BeFalse();
        message.GetProperty("priority").GetString().Should().Be("high");

        var data = message.GetProperty("data");
        data.GetProperty("title").GetString().Should().Be("Nuevo consumo");
        data.GetProperty("body").GetString().Should().Be("S/ 8.00 en Taxi. Asígnale una categoría.");
        data.GetProperty("categoryId").GetString().Should().Be("pendingUncategorized");
        data.GetProperty("action").GetString().Should().Be("review-pending");
        data.GetProperty("pendingExpenseId").GetInt32().Should().Be(42);
    }

    [Fact]
    public void Ios_ShouldStayANormalPushEvenWhenPresentedByApp()
    {
        var message = Build(presentedByApp: true, DeviceToken.Create("ExponentPushToken[ios]", DevicePlatform.Ios))[0];

        message.GetProperty("title").GetString().Should().Be("Nuevo consumo");
        message.GetProperty("categoryId").GetString().Should().Be("pendingUncategorized");
        message.GetProperty("data").TryGetProperty("title", out _).Should().BeFalse();
    }

    [Fact]
    public void Android_NotPresentedByApp_ShouldStayANormalPush()
    {
        var message = Build(presentedByApp: false, DeviceToken.Create("ExponentPushToken[android]", DevicePlatform.Android))[0];

        message.GetProperty("title").GetString().Should().Be("Nuevo consumo");
        message.GetProperty("channelId").GetString().Should().Be("expenses");
    }

    [Fact]
    public void NormalPushWithoutButtonsOrBadge_LeavesThoseFieldsOut()
    {
        // Como la de confirmar el reenvío de Gmail o "Reconecta tu Outlook": con categoryId en null Expo rechaza el envío.
        var messages = ExpoPushNotificationService.BuildMessages(
            [
                DeviceToken.Create("ExponentPushToken[android]", DevicePlatform.Android),
                DeviceToken.Create("ExponentPushToken[ios]", DevicePlatform.Ios),
            ],
            "Confirma el reenvío de Gmail",
            "Toca para confirmar el reenvío.",
            new { action = "email-forwarding" },
            badge: null,
            categoryId: null,
            presentedByApp: false);

        var json = JsonSerializer.SerializeToElement(messages, JsonSerializerOptions.Web).EnumerateArray();

        json.Should().AllSatisfy(m =>
        {
            m.TryGetProperty("categoryId", out _).Should().BeFalse();
            m.TryGetProperty("badge", out _).Should().BeFalse();
            m.GetProperty("title").GetString().Should().Be("Confirma el reenvío de Gmail");
            m.GetProperty("data").GetProperty("action").GetString().Should().Be("email-forwarding");
            // Con la normal, Android la demora mientras el teléfono está en reposo.
            m.GetProperty("priority").GetString().Should().Be("high");
        });
    }

    [Fact]
    public void ShouldKeepOneMessagePerTokenInOrder()
    {
        var messages = Build(
            presentedByApp: true,
            DeviceToken.Create("ExponentPushToken[ios]", DevicePlatform.Ios),
            DeviceToken.Create("ExponentPushToken[android]", DevicePlatform.Android));

        messages.Select(m => m.GetProperty("to").GetString())
            .Should().Equal("ExponentPushToken[ios]", "ExponentPushToken[android]");
    }
}
