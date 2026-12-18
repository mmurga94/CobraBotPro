using System.Text.Json;
using CobraBotPro.Application.PendingAlarmServices.Common;
using CobraBotPro.Application.PendingAlarmServices.RingPendingAlarm.RequestAndHandler;
using CobraBotPro.Application.PendingAlarmServices.TurnOffPendingAlarm.RequestAndHandler;
using CobraBotPro.Application.PendingAlarmServices.UpdatePendingAlarm.RequestAndHandler;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Infrastructure.GmailManagement;
using CobraBotPro.Infrastructure.NotificationManagement;
using CobraBotPro.Infrastructure.PendingAlarmManagement;
using FluentAssertions;
using Microsoft.Extensions.Configuration;
using Moq;

namespace CobraBotPro.Application.Tests.PendingAlarmServices;

/// <summary>
/// La alarma de consumos pendientes: desde la hora que eligió (hora de su teléfono) y hasta la medianoche, si hay
/// consumos sin revisar, suena cada 10 minutos, salvo el día que tocó "Apagar por hoy".
/// </summary>
public class PendingAlarmTests
{
    private static readonly Guid UserId = Guid.NewGuid();

    // Lima es UTC-5 todo el año: las 22:00 de Lima del 18 son las 03:00 UTC del 19.
    private static readonly DateTime LimaTenPm = new(2026, 12, 19, 3, 0, 0, DateTimeKind.Utc);
    private static readonly DateOnly LimaDay = new(2026, 12, 18);

    private readonly UserSettings settings = UserSettings.CreateDefault();
    private readonly FakeTime time = new(LimaTenPm);
    private readonly Mock<IPushNotificationService> push = new();
    private readonly List<DeviceToken> devices = [];
    private int pendingCount = 3;

    private readonly IPendingAlarmTokenService tokens = new PendingAlarmTokenService(new ConfigurationBuilder()
        .AddInMemoryCollection(new Dictionary<string, string?> { ["Auth:JwtSecret"] = "secreto-de-prueba" })
        .Build());

    public PendingAlarmTests()
    {
        settings.UserId = UserId;
        settings.SetPendingAlarm(true, new TimeOnly(22, 0), "America/Lima");
    }

    [Fact]
    public void BeforeItsTime_DoesNotRing()
    {
        PendingAlarmSchedule.Due(settings, LimaTenPm.AddMinutes(-1)).Should().BeNull();
        PendingAlarmSchedule.Due(settings, LimaTenPm).Should().Be(new PendingAlarmRing(LimaDay, FirstOfTheDay: true));
    }

    [Fact]
    public void RingsUntilMidnight_ThenTheNextDayAgainFromItsTime()
    {
        PendingAlarmSchedule.Due(settings, LimaTenPm.AddMinutes(119)).Should().NotBeNull();

        // Medianoche en Lima: ya es el día siguiente y antes de las 22:00.
        PendingAlarmSchedule.Due(settings, LimaTenPm.AddHours(2)).Should().BeNull();
    }

    [Fact]
    public void RingsAgainEvery10Minutes()
    {
        settings.MarkPendingAlarmRung(LimaTenPm);

        PendingAlarmSchedule.Due(settings, LimaTenPm.AddMinutes(5)).Should().BeNull();
        // El worker revisa una vez por minuto: unos segundos antes ya cuenta, para no pasar a cada 11.
        PendingAlarmSchedule.Due(settings, LimaTenPm.AddMinutes(10).AddSeconds(-20))
            .Should().Be(new PendingAlarmRing(LimaDay, FirstOfTheDay: false));
    }

    [Fact]
    public void YesterdaysRing_DoesNotCount()
    {
        settings.MarkPendingAlarmRung(LimaTenPm.AddDays(-1).AddHours(1));

        PendingAlarmSchedule.Due(settings, LimaTenPm).Should().Be(new PendingAlarmRing(LimaDay, FirstOfTheDay: true));
    }

    [Fact]
    public void TurnedOffToday_DoesNotRingUntilTomorrow()
    {
        settings.TurnOffPendingAlarmOn(LimaDay);

        PendingAlarmSchedule.Due(settings, LimaTenPm.AddMinutes(30)).Should().BeNull();
        PendingAlarmSchedule.Due(settings, LimaTenPm.AddDays(1)).Should().NotBeNull();
    }

    [Fact]
    public void TurningItOnAgainFromSettings_LetsItRingToday()
    {
        settings.TurnOffPendingAlarmOn(LimaDay);
        settings.SetPendingAlarm(false, new TimeOnly(22, 0), "America/Lima");
        settings.SetPendingAlarm(true, new TimeOnly(22, 0), "America/Lima");

        PendingAlarmSchedule.Due(settings, LimaTenPm).Should().NotBeNull();
    }

    [Fact]
    public void UsesThePhonesTimeZone()
    {
        settings.SetPendingAlarm(true, new TimeOnly(22, 0), "America/Mexico_City");

        // Las 22:00 de Lima son las 21:00 en Ciudad de México.
        PendingAlarmSchedule.Due(settings, LimaTenPm).Should().BeNull();
        PendingAlarmSchedule.Due(settings, LimaTenPm.AddHours(1)).Should().NotBeNull();
    }

    [Fact]
    public async Task WithPendingExpenses_RingsOnAndroidAndOnIphonesWithoutTheirOwnAlarm()
    {
        devices.Add(DeviceToken.Create("ExponentPushToken[android]", DevicePlatform.Android));
        devices.Add(DeviceToken.Create("ExponentPushToken[iphone-viejo]", DevicePlatform.Ios));
        devices.Add(DeviceToken.Create("ExponentPushToken[iphone-26]", DevicePlatform.Ios, hasOwnAlarm: true));

        await Ring();

        push.Verify(p => p.SendPendingAlarmAsync(
            It.Is<IReadOnlyCollection<DeviceToken>>(d => d.Select(x => x.Token).SequenceEqual(new[] { "ExponentPushToken[android]", "ExponentPushToken[iphone-viejo]" })),
            It.Is<PendingAlarmPush>(a => a.Title == "Tienes 3 consumos sin registrar"),
            It.IsAny<CancellationToken>()), Times.Once);
        settings.PendingAlarmLastRungAt.Should().Be(LimaTenPm);
    }

    [Fact]
    public async Task WithoutPendingExpenses_DoesNotRing()
    {
        devices.Add(DeviceToken.Create("ExponentPushToken[android]", DevicePlatform.Android));
        pendingCount = 0;

        await Ring();

        push.VerifyNoOtherCalls();
        settings.PendingAlarmLastRungAt.Should().BeNull();
    }

    [Fact]
    public async Task IphoneWithItsOwnAlarm_GetsOneNoticeOnlyIfItSkippedTodaysAlarm()
    {
        devices.Add(DeviceToken.Create("ExponentPushToken[iphone-26]", DevicePlatform.Ios, hasOwnAlarm: true));

        await Ring();
        push.VerifyNoOtherCalls();

        // Lo había dejado todo en cero poco antes y se la saltó; después llegó un consumo.
        settings.SetPendingAlarmSkipped(LimaDay, true);
        await Ring();
        push.Verify(p => p.SendPendingAlarmAsync(
            It.Is<IReadOnlyCollection<DeviceToken>>(d => d.Count == 1),
            It.IsAny<PendingAlarmPush>(), It.IsAny<CancellationToken>()), Times.Once);

        // Uno solo: a los 10 minutos no se repite.
        time.Now = LimaTenPm.AddMinutes(10);
        await Ring();
        push.Verify(p => p.SendPendingAlarmAsync(
            It.IsAny<IReadOnlyCollection<DeviceToken>>(), It.IsAny<PendingAlarmPush>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task TheAlarmCarriesATokenToTurnItOffForThatDay()
    {
        devices.Add(DeviceToken.Create("ExponentPushToken[android]", DevicePlatform.Android));
        PendingAlarmPush? sent = null;
        push.Setup(p => p.SendPendingAlarmAsync(It.IsAny<IReadOnlyCollection<DeviceToken>>(), It.IsAny<PendingAlarmPush>(), It.IsAny<CancellationToken>()))
            .Callback<IReadOnlyCollection<DeviceToken>, PendingAlarmPush, CancellationToken>((_, p, _) => sent = p);

        await Ring();
        var result = await TurnOff(sent!.OffToken);

        result.IsSuccess.Should().BeTrue();
        settings.PendingAlarmOffOn.Should().Be(LimaDay);
        PendingAlarmSchedule.Due(settings, LimaTenPm.AddMinutes(10)).Should().BeNull();
    }

    [Fact]
    public async Task ATamperedTokenOrAnotherKindOfSignedState_IsRejected()
    {
        var token = tokens.Create(UserId, LimaDay);
        var otherUser = token.Replace(UserId.ToString("N"), Guid.NewGuid().ToString("N"));
        var outlookState = new OAuthStateService(new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Auth:JwtSecret"] = "secreto-de-prueba" })
            .Build()).Create(UserId);

        (await TurnOff(otherUser)).IsFailure.Should().BeTrue();
        (await TurnOff(outlookState)).IsFailure.Should().BeTrue();
        settings.PendingAlarmOffOn.Should().BeNull();
    }

    [Theory]
    [InlineData("22:00", "Marte/Olympus")]
    [InlineData("10pm", "America/Lima")]
    public async Task Update_RejectsAnInvalidTimeOrTimeZone(string alarmTime, string timeZone)
    {
        var result = await new UpdatePendingAlarmHandler(SettingsRepository(), Mock.Of<IUnitOfWork>())
            .Handle(new UpdatePendingAlarmRequest { Enabled = true, Time = alarmTime, TimeZone = timeZone }, CancellationToken.None);

        result.IsFailure.Should().BeTrue();
    }

    [Fact]
    public void AndroidGetsASilentAlarm_AndIphoneAnUrgentNoticeWithTheTurnOffButton()
    {
        var messages = ExpoPushNotificationService.BuildPendingAlarmMessages(
            [
                DeviceToken.Create("ExponentPushToken[android]", DevicePlatform.Android),
                DeviceToken.Create("ExponentPushToken[ios]", DevicePlatform.Ios),
            ],
            new PendingAlarmPush("Tienes 3 consumos sin registrar", "Revísalos", "token-de-hoy"));
        var json = JsonSerializer.SerializeToElement(messages, JsonSerializerOptions.Web).EnumerateArray().ToArray();

        var android = json[0];
        android.TryGetProperty("title", out _).Should().BeFalse();
        android.GetProperty("priority").GetString().Should().Be("high");
        android.GetProperty("ttl").GetInt32().Should().Be(600);
        android.GetProperty("data").GetProperty("action").GetString().Should().Be("pending-alarm");
        android.GetProperty("data").GetProperty("offToken").GetString().Should().Be("token-de-hoy");

        var ios = json[1];
        ios.GetProperty("title").GetString().Should().Be("Tienes 3 consumos sin registrar");
        ios.GetProperty("interruptionLevel").GetString().Should().Be("time-sensitive");
        ios.GetProperty("categoryId").GetString().Should().Be("pendingAlarm");
        ios.GetProperty("data").GetProperty("action").GetString().Should().Be("pending-alarm");
    }

    private Task Ring()
    {
        var pending = new Mock<IPendingExpenseRepository>();
        pending.Setup(r => r.CountPendingAsync()).ReturnsAsync(() => pendingCount);
        var deviceRepository = new Mock<IDeviceTokenRepository>();
        deviceRepository.Setup(r => r.GetForCurrentUserAsync()).ReturnsAsync(() => devices);

        return new RingPendingAlarmHandler(
            SettingsRepository(), pending.Object, deviceRepository.Object, push.Object, tokens,
            CurrentUser().Object, Mock.Of<IUnitOfWork>(), time).Handle(new RingPendingAlarmRequest(), CancellationToken.None);
    }

    private async Task<Common.CommandResponse<MediatR.Unit>> TurnOff(string token)
    {
        var currentUser = CurrentUser();
        var result = await new TurnOffPendingAlarmTodayHandler(SettingsRepository(), Mock.Of<IUnitOfWork>(), tokens, currentUser.Object, time)
            .Handle(new TurnOffPendingAlarmTodayRequest { Token = token }, CancellationToken.None);
        if (result.IsSuccess) currentUser.Verify(c => c.BeginUserScope(UserId));
        return result;
    }

    private static Mock<ICurrentUserService> CurrentUser()
    {
        var currentUser = new Mock<ICurrentUserService>();
        currentUser.Setup(c => c.GetCurrentUserId()).Returns(UserId);
        currentUser.Setup(c => c.BeginUserScope(It.IsAny<Guid>())).Returns(Mock.Of<IDisposable>());
        return currentUser;
    }

    private IUserSettingsRepository SettingsRepository()
    {
        var repository = new Mock<IUserSettingsRepository>();
        repository.Setup(r => r.GetByUserIdAsync()).ReturnsAsync(settings);
        return repository.Object;
    }

    private sealed class FakeTime(DateTime now) : TimeProvider
    {
        public DateTime Now { get; set; } = now;
        public override DateTimeOffset GetUtcNow() => new(Now, TimeSpan.Zero);
    }
}
