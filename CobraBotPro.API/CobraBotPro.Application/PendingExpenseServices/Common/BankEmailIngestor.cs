using CobraBotPro.Application.ExpenseServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;

namespace CobraBotPro.Application.PendingExpenseServices.Common;

/// <summary>
/// Pendientes recién agregados al unit of work, con los gastos recientes del usuario que se usaron
/// para sugerir la categoría y que la push vuelve a usar para avisar de duplicados.
/// </summary>
public record StagedPendingExpenses(IReadOnlyList<PendingExpense> Created, IReadOnlyList<Expense> RecentExpenses);

/// <summary>
/// Convierte correos del banco en gastos pendientes de revisión y avisa con una push. Lo comparten
/// la conexión con Outlook y el reenvío de correos: cada fuente solo se ocupa de conseguir los correos
/// y de descartar los que ya ingirió (por <see cref="EmailMessage.Id"/>).
/// </summary>
public class BankEmailIngestor(
    IBankEmailParserService parserService,
    IPendingExpenseRepository pendingExpenseRepository,
    IExpenseRepository expenseRepository,
    IPaymentMethodRepository paymentMethodRepository,
    IUserSettingsRepository userSettingsRepository,
    IPushNotificationService pushNotificationService,
    IPendingExpenseTokenService tokenService)
{
    // Más consumos que esto en una sola ingesta (p. ej. el primer sync de varios días) se resumen en
    // una sola push, para no llenar la bandeja de notificaciones.
    private const int MaxIndividualNotifications = 3;

    // Categorías de notificación que registra la app (features/notifications/pendingActions.ts):
    // definen los botones de la push. Sin "-" ni ":", que expo-notifications no soporta en estos ids.
    private const string ReviewCategory = "pendingReview";               // Descartar · Guardar · Editar
    private const string UncategorizedCategory = "pendingUncategorized"; // Descartar · Asignar categoría

    // Lo que viene del correo tiene que entrar en la columna: si no, SaveChanges falla y la fuente
    // reintenta el mismo correo sin fin (Outlook lo vuelve a listar; el reenvío lo vuelve a entregar).
    private const int MaxDescriptionLength = 500;

    // El correo se guarda para verlo tal cual al revisar. Un HTML más grande que esto trae imágenes incrustadas:
    // se muestra el texto.
    private const int MaxEmailHtmlLength = 512 * 1024;

    /// <summary>
    /// Parsea los correos y agrega al unit of work un pendiente por cada consumo. No guarda: la fuente
    /// persiste lo suyo en la misma transacción (p. ej. hasta cuándo sincronizó Outlook) y después llama a
    /// <see cref="NotifyAsync"/>, que necesita los ids ya asignados.
    /// </summary>
    public async Task<StagedPendingExpenses> StageAsync(IReadOnlyList<EmailMessage> messages, CancellationToken cancellationToken)
    {
        if (messages.Count == 0) return new([], []);

        var settings = await userSettingsRepository.GetByUserIdAsync() ?? UserSettings.CreateDefault();
        var localCurrency = settings.LocalCurrency;
        var allowAi = settings.AiConsentAt is not null;

        // Un solo viaje a la base para todos los mensajes: sugiere la categoría y arma el aviso de
        // duplicado de la push.
        var recentExpenses = (await expenseRepository.GetExpensesByUserAsync(DateTime.UtcNow.AddMonths(-2), DateTime.UtcNow)).ToList();
        var categorySuggestions = CategorySuggestionIndex.Build(recentExpenses);

        var created = new List<PendingExpense>();

        // Medios de pago por huella. Se cargan con el primer correo que trae uno, y los que se crean
        // se suman acá: dos consumos de la misma tarjeta nueva en esta ingesta no la crean dos veces.
        Dictionary<string, PaymentMethod>? paymentMethodsByKey = null;

        foreach (var message in messages)
        {
            var parsed = await parserService.ParseAsync(
                message.From, message.Subject, message.Body, localCurrency.ToString(), message.ReceivedAt, allowAi, cancellationToken);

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
                externalId: message.Id,
                description: Truncate(parsed.Description, MaxDescriptionLength),
                amount: parsed.Amount,
                date: DateTime.SpecifyKind(parsed.Date, DateTimeKind.Utc),
                currency: currency,
                suggestedCategoryId: suggested?.CategoryId,
                paymentMethod: paymentMethod,
                time: parsed.Time,
                email: PendingExpenseEmail.Create(
                    Truncate(message.From, 500),
                    Truncate(message.Subject, 1000),
                    message.ReceivedAt,
                    message.Html is { Length: > 0 and <= MaxEmailHtmlLength } ? message.Html : null,
                    message.Body));

            await pendingExpenseRepository.CreateAsync(pending);
            created.Add(pending);
        }

        return new(created, recentExpenses);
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

    /// <summary>Push de los pendientes que <see cref="StageAsync"/> agregó, una vez guardados.</summary>
    public async Task NotifyAsync(StagedPendingExpenses staged, CancellationToken cancellationToken)
    {
        var (created, recentExpenses) = staged;
        if (created.Count == 0) return;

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
            var isDuplicate = ExpenseDuplicateFinder.Find(
                recentExpenses, pending.Description, pending.Amount, pending.Date, pending.Currency.ToString()).IsDuplicate;
            var (title, body, categoryId) = BuildNotification(pending, isDuplicate, recentExpenses);

            await pushNotificationService.SendToCurrentUserAsync(
                title,
                body,
                new
                {
                    action = "review-pending",
                    pendingExpenseId = pending.Id,
                    // Para "Guardar" y "Descartar" desde la notificación, sin depender de la sesión.
                    actionToken = tokenService.Create(pending.UserId, pending.Id),
                    // El consumo completo: al tocar la push la app muestra la card al instante, sin
                    // esperar a pedir la lista de pendientes.
                    expense = new
                    {
                        id = pending.Id,
                        description = pending.Description,
                        amount = pending.Amount,
                        date = pending.Date,
                        time = pending.Time,
                        hasEmail = pending.Email is not null,
                        currency = pending.Currency.ToString(),
                        detail = pending.Detail,
                        suggestedCategoryId = pending.SuggestedCategoryId,
                        paymentMethodId = pending.PaymentMethodId,
                        isDuplicate,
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
    /// revisión (<see cref="ExpenseDuplicateFinder"/>), para que la push y la card digan lo mismo. Los
    /// consumos del correo no avisan de posibles duplicados (mismo monto con otra descripción o fecha).
    /// </summary>
    private static (string Title, string Body, string CategoryId) BuildNotification(
        PendingExpense pending, bool isDuplicate, IReadOnlyList<Expense> recentExpenses)
    {
        var amount = FormatAmount(pending.Currency, pending.Amount);

        if (isDuplicate)
            return ("Consumo duplicado", $"{amount} en {pending.Description} ya está registrado. ¿Lo guardas igual?", ReviewCategory);

        var categoryName = pending.SuggestedCategoryId is { } categoryId
            ? recentExpenses.FirstOrDefault(e => e.CategoryId == categoryId)?.Category?.Name
            : null;

        return categoryName is null
            ? ("Nuevo consumo", $"{amount} en {pending.Description}. Asígnale una categoría.", UncategorizedCategory)
            : ("Nuevo consumo", $"{amount} en {pending.Description}. Categoría automática: {categoryName}.", ReviewCategory);
    }

    private static string FormatAmount(Currency currency, decimal amount) => $"{CurrencySymbol(currency)} {amount:N2}";

    // Sin partir un emoji al medio: medio par sustituto no se puede guardar.
    private static string Truncate(string value, int maxLength)
    {
        if (value.Length <= maxLength) return value;
        return value[..(char.IsHighSurrogate(value[maxLength - 1]) ? maxLength - 1 : maxLength)];
    }

    private static string CurrencySymbol(Currency currency) => currency switch
    {
        Currency.PEN => "S/",
        Currency.USD => "US$",
        Currency.EUR => "€",
        Currency.GBP => "£",
        _ => currency.ToString(),
    };
}
