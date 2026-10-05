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
    IPaymentMethodRepository paymentMethodRepository,
    IUserSettingsRepository userSettingsRepository,
    ITokenProtector tokenProtector,
    IPushNotificationService pushNotificationService,
    IUnitOfWork unitOfWork,
    ILogger<IngestGmailMessagesHandler> logger)
    : IRequestHandler<IngestGmailMessagesRequest, int>
{
    // Más consumos que esto en una sola ingesta (p. ej. el primer sync de varios días) se resumen en
    // una sola push, para no llenar la bandeja de notificaciones.
    private const int MaxIndividualNotifications = 3;

    // Categorías de notificación que registra la app (features/notifications/pendingActions.ts):
    // definen los botones de la push. Sin "-" ni ":", que expo-notifications no soporta en estos ids.
    private const string ReviewCategory = "pendingReview";               // Descartar · Guardar · Editar
    private const string UncategorizedCategory = "pendingUncategorized"; // Descartar · Asignar categoría

    public async Task<int> Handle(IngestGmailMessagesRequest request, CancellationToken cancellationToken)
    {
        var connection = await connectionRepository.GetForCurrentUserAsync();
        // Si ya se pidió reconectar, no se reintenta: cada correo nuevo volvería a mandar la push.
        if (connection is null || !connection.IsActive || connection.NeedsReconnect)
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
        catch (Exception ex) when (ex is GoogleRefreshTokenRevokedException or TokenUnreadableException)
        {
            // Revocado en Google o ilegible aquí (se perdieron las claves de cifrado): en ambos casos
            // el token no sirve más y solo lo arregla volver a conectar.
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

        // Un solo viaje a la base para todos los mensajes: sugiere la categoría y arma el aviso de
        // duplicado de la push.
        List<Expense> recentExpenses = toProcess.Count == 0
            ? []
            : (await expenseRepository.GetExpensesByUserAsync(DateTime.UtcNow.AddMonths(-2), DateTime.UtcNow)).ToList();

        var created = await CreatePendingExpensesAsync(accessToken, toProcess, localCurrency, recentExpenses, cancellationToken);

        if (latestHistoryId.HasValue) connection.UpdateHistoryId(latestHistoryId.Value);
        await unitOfWork.SaveChangesAsync();

        if (created.Count > 0)
            await NotifyAsync(created, recentExpenses, cancellationToken);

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
        string accessToken,
        IReadOnlyList<string> messageIds,
        Currency localCurrency,
        List<Expense> recentExpenses,
        CancellationToken cancellationToken)
    {
        var created = new List<PendingExpense>();
        var categorySuggestions = CategorySuggestionIndex.Build(recentExpenses);

        // Medios de pago por huella. Se cargan con el primer correo que trae uno, y los que se crean
        // se suman acá: dos consumos de la misma tarjeta nueva en esta ingesta no la crean dos veces.
        Dictionary<string, PaymentMethod>? paymentMethodsByKey = null;

        foreach (var messageId in messageIds)
        {
            var message = await gmailApiService.GetMessageAsync(accessToken, messageId, cancellationToken);
            if (message is null) continue;

            var parsed = await parserService.ParseAsync(
                message.From, message.Subject, message.Body, localCurrency.ToString(), message.ReceivedAt, cancellationToken);

            if (parsed is null || !parsed.IsExpense) continue;

            var currency = Enum.TryParse<Currency>(parsed.Currency, true, out var parsedCurrency) ? parsedCurrency : localCurrency;
            var suggested = categorySuggestions.Find(parsed.Description);

            PaymentMethod? paymentMethod = null;
            if (parsed.PaymentSource is { } source)
            {
                paymentMethodsByKey ??= (await paymentMethodRepository.GetByUserAsync())
                    .Where(m => m.MatchKey is not null)
                    .ToDictionary(m => m.MatchKey!);

                paymentMethod = await FindOrCreatePaymentMethodAsync(source, paymentMethodsByKey);
            }

            var pending = PendingExpense.Create(
                externalId: messageId,
                description: parsed.Description,
                amount: parsed.Amount,
                date: DateTime.SpecifyKind(parsed.Date, DateTimeKind.Utc),
                currency: currency,
                suggestedCategoryId: suggested?.CategoryId,
                detail: BuildDetail(parsed.Bank, message.Subject),
                paymentMethod: paymentMethod);

            await pendingExpenseRepository.CreateAsync(pending);
            created.Add(pending);
        }

        return created;
    }

    /// <summary>
    /// La primera vez que aparece una tarjeta o billetera se crea sola, con el nombre que arma la
    /// plantilla. Desde ahí el usuario puede renombrarla o cambiarle el tipo, y los consumos
    /// siguientes con la misma huella la reusan.
    /// </summary>
    private async Task<PaymentMethod> FindOrCreatePaymentMethodAsync(PaymentSource source, Dictionary<string, PaymentMethod> byKey)
    {
        if (byKey.TryGetValue(source.Key, out var existing)) return existing;

        var created = await paymentMethodRepository.CreateAsync(PaymentMethod.Create(source.Name, source.Type, source.Key));
        byKey[source.Key] = created;
        return created;
    }

    private async Task NotifyAsync(List<PendingExpense> created, List<Expense> recentExpenses, CancellationToken cancellationToken)
    {
        // Los recién creados ya están persistidos, así que el conteo los incluye.
        var pendingCount = await pendingExpenseRepository.CountPendingAsync();

        if (created.Count > MaxIndividualNotifications)
        {
            await pushNotificationService.SendToCurrentUserAsync(
                $"{created.Count} consumos nuevos",
                "Toca para revisarlos.",
                new { action = "review-pending" },
                pendingCount,
                presentedByApp: true,
                cancellationToken: cancellationToken);
            return;
        }

        foreach (var pending in created)
        {
            var duplicate = ExpenseDuplicateFinder.Find(
                recentExpenses, pending.Description, pending.Amount, pending.Date, pending.Currency.ToString());
            var (title, body, categoryId) = BuildNotification(pending, duplicate, recentExpenses);

            await pushNotificationService.SendToCurrentUserAsync(
                title,
                body,
                new
                {
                    action = "review-pending",
                    pendingExpenseId = pending.Id,
                    // El consumo completo: al tocar la push la app muestra la card al instante, sin
                    // esperar a pedir la lista de pendientes.
                    expense = new
                    {
                        id = pending.Id,
                        description = pending.Description,
                        amount = pending.Amount,
                        date = pending.Date,
                        currency = pending.Currency.ToString(),
                        detail = pending.Detail,
                        suggestedCategoryId = pending.SuggestedCategoryId,
                        paymentMethodId = pending.PaymentMethodId,
                        isDuplicate = duplicate.IsDuplicate,
                        posibleDuplicateExpense = duplicate.PosibleDuplicate.ToModel(),
                    },
                },
                pendingCount,
                categoryId,
                presentedByApp: true,
                cancellationToken: cancellationToken);
        }
    }

    /// <summary>
    /// Texto y botones de la push de un consumo. El duplicado usa el mismo criterio que la pantalla de
    /// revisión (<see cref="ExpenseDuplicateFinder"/>), para que la push y la card digan lo mismo.
    /// </summary>
    private static (string Title, string Body, string CategoryId) BuildNotification(
        PendingExpense pending, ExpenseDuplicateMatch duplicate, List<Expense> recentExpenses)
    {
        var amount = FormatAmount(pending.Currency, pending.Amount);

        if (duplicate.IsDuplicate)
            return ("Consumo duplicado", $"{amount} en {pending.Description} ya está registrado. ¿Lo guardas igual?", ReviewCategory);

        if (duplicate.PosibleDuplicate is { } similar)
            return ("Posible duplicado",
                $"{amount} en {pending.Description}. Ya tienes {FormatAmount(similar.Currency, similar.Amount)} en {similar.Description} el {similar.Date:dd/MM}.",
                ReviewCategory);

        var categoryName = pending.SuggestedCategoryId is { } categoryId
            ? recentExpenses.FirstOrDefault(e => e.CategoryId == categoryId)?.Category?.Name
            : null;

        return categoryName is null
            ? ("Nuevo consumo", $"{amount} en {pending.Description}. Asígnale una categoría.", UncategorizedCategory)
            : ("Nuevo consumo", $"{amount} en {pending.Description}. Categoría automática: {categoryName}.", ReviewCategory);
    }

    private static string FormatAmount(Currency currency, decimal amount) => $"{CurrencySymbol(currency)} {amount:N2}";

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
