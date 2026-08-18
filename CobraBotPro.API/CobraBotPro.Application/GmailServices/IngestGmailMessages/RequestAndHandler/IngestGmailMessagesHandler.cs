using CobraBotPro.Application.ExpenseServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Application.GmailServices.IngestGmailMessages.RequestAndHandler;

public class IngestGmailMessagesHandler(
    IGmailConnectionRepository connectionRepository,
    IGoogleOAuthService googleOAuthService,
    IGmailApiService gmailApiService,
    IBankEmailParserService parserService,
    IPendingExpenseRepository pendingExpenseRepository,
    IExpenseRepository expenseRepository,
    IUserSettingsRepository userSettingsRepository,
    ITokenProtector tokenProtector,
    IPushNotificationService pushNotificationService,
    IUnitOfWork unitOfWork,
    ILogger<IngestGmailMessagesHandler> logger)
    : IRequestHandler<IngestGmailMessagesRequest, int>
{
    public async Task<int> Handle(IngestGmailMessagesRequest request, CancellationToken cancellationToken)
    {
        var connection = await connectionRepository.GetForCurrentUserAsync();
        if (connection is null || !connection.IsActive)
        {
            logger.LogInformation("No hay conexión de Gmail activa; nada que ingerir.");
            return 0;
        }

        string accessToken;
        try
        {
            accessToken = await googleOAuthService.GetAccessTokenAsync(
                tokenProtector.Unprotect(connection.EncryptedRefreshToken), cancellationToken);
        }
        catch (GoogleRefreshTokenRevokedException ex)
        {
            logger.LogWarning(ex, "El refresh token de Gmail dejó de ser válido; hay que reconectar.");
            connection.MarkNeedsReconnect();
            await unitOfWork.SaveChangesAsync();

            await pushNotificationService.SendToCurrentUserAsync(
                "Reconecta tu Gmail",
                "Perdimos el acceso a tu correo. Vuelve a conectarlo para seguir registrando tus consumos.",
                new { action = "reconnect-gmail" },
                cancellationToken: cancellationToken);

            return 0;
        }

        var (messageIds, latestHistoryId) = await ResolveNewMessageIdsAsync(accessToken, connection.LastHistoryId, cancellationToken);
        if (messageIds.Count == 0)
        {
            if (latestHistoryId.HasValue) connection.UpdateHistoryId(latestHistoryId.Value);
            await unitOfWork.SaveChangesAsync();
            return 0;
        }

        var alreadyKnown = (await pendingExpenseRepository.GetExistingExternalIdsAsync(messageIds)).ToHashSet();
        var toProcess = messageIds.Where(id => !alreadyKnown.Contains(id)).ToList();

        var settings = await userSettingsRepository.GetByUserIdAsync() ?? UserSettings.CreateDefault();
        var localCurrency = settings.LocalCurrency;

        var created = await CreatePendingExpensesAsync(accessToken, toProcess, localCurrency, cancellationToken);

        if (latestHistoryId.HasValue) connection.UpdateHistoryId(latestHistoryId.Value);
        await unitOfWork.SaveChangesAsync();

        if (created.Count > 0)
            await NotifyAsync(created, cancellationToken);

        logger.LogInformation("Ingesta de Gmail: {Total} mensaje(s) revisados, {Created} gasto(s) pendiente(s) creados.",
            toProcess.Count, created.Count);

        return created.Count;
    }

    private async Task<(IReadOnlyList<string> MessageIds, long? LatestHistoryId)> ResolveNewMessageIdsAsync(
        string accessToken, long lastHistoryId, CancellationToken cancellationToken)
    {
        if (lastHistoryId > 0)
        {
            var history = await gmailApiService.ListHistoryAsync(accessToken, lastHistoryId, cancellationToken);
            if (!history.HistoryExpired)
                return (history.MessageIds, history.LatestHistoryId);
        }

        // Sin punto de partida usable: se cae al listado por remitente de los últimos días.
        var ids = await gmailApiService.ListBankSenderMessageIdsAsync(accessToken, cancellationToken);
        var profile = await gmailApiService.GetProfileAsync(accessToken, cancellationToken);

        return (ids, profile.HistoryId);
    }

    private async Task<List<PendingExpense>> CreatePendingExpensesAsync(
        string accessToken, IReadOnlyList<string> messageIds, Currency localCurrency, CancellationToken cancellationToken)
    {
        var created = new List<PendingExpense>();
        if (messageIds.Count == 0) return created;

        // Un solo viaje a la base para sugerir categoría y detectar duplicados de todos los mensajes.
        var recentExpenses = (await expenseRepository.GetExpensesByUserAsync(DateTime.UtcNow.AddMonths(-2), DateTime.UtcNow)).ToList();
        var categorySuggestions = CategorySuggestionIndex.Build(recentExpenses);

        foreach (var messageId in messageIds)
        {
            var message = await gmailApiService.GetMessageAsync(accessToken, messageId, cancellationToken);
            if (message is null) continue;

            var parsed = await parserService.ParseAsync(
                message.From, message.Subject, message.Body, localCurrency.ToString(), message.ReceivedAt, cancellationToken);

            if (parsed is null || !parsed.IsExpense) continue;

            var currency = Enum.TryParse<Currency>(parsed.Currency, true, out var parsedCurrency) ? parsedCurrency : localCurrency;
            var suggested = categorySuggestions.Find(parsed.Description);

            var isDuplicate = recentExpenses.Any(e =>
                e.Amount == parsed.Amount && Math.Abs((e.Date.Date - parsed.Date.Date).TotalDays) <= 1);

            var pending = PendingExpense.Create(
                externalId: messageId,
                description: parsed.Description,
                amount: parsed.Amount,
                date: DateTime.SpecifyKind(parsed.Date, DateTimeKind.Utc),
                currency: currency,
                suggestedCategoryId: suggested?.CategoryId,
                detail: BuildDetail(parsed.Bank, message.Subject),
                isDuplicate: isDuplicate);

            await pendingExpenseRepository.CreateAsync(pending);
            created.Add(pending);
        }

        return created;
    }

    private async Task NotifyAsync(List<PendingExpense> created, CancellationToken cancellationToken)
    {
        // Los recién creados ya están persistidos, así que el conteo los incluye.
        var pendingCount = await pendingExpenseRepository.CountPendingAsync();

        var (title, body) = created.Count == 1
            ? ("Nuevo consumo", $"{CurrencySymbol(created[0].Currency)} {created[0].Amount:N2} en {created[0].Description}. Toca para categorizarlo.")
            : ($"{created.Count} consumos nuevos", "Toca para categorizarlos.");

        await pushNotificationService.SendToCurrentUserAsync(
            title,
            body,
            new { action = "review-pending", pendingExpenseId = created.Count == 1 ? created[0].Id : (int?)null },
            pendingCount,
            cancellationToken);
    }

    private static string BuildDetail(string? bank, string subject)
        => string.IsNullOrWhiteSpace(bank) ? subject : $"{bank} · {subject}";

    private static string CurrencySymbol(Currency currency) => currency switch
    {
        Currency.PEN => "S/",
        Currency.USD => "US$",
        Currency.EUR => "€",
        Currency.GBP => "£",
        _ => currency.ToString(),
    };
}
