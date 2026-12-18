using System.Globalization;
using System.Text.RegularExpressions;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

/// <summary>
/// Lo que comparten los correos de BCP, Interbank, BBVA, Yape, Banco Falabella y Sip: son constancias con pares
/// etiqueta/valor ("Comercio:", "Monto", "Fecha y hora") donde el valor puede estar en la misma
/// línea o en la siguiente, seguidos de un pie de página legal largo que hay que ignorar.
/// </summary>
internal abstract partial class BankEmailTemplateBase : IBankEmailTemplate
{
    public abstract string Bank { get; }

    public abstract string[] SenderDomains { get; }

    /// <summary>
    /// Dónde empieza el pie de página legal. Todo lo que sigue es texto fijo con palabras como
    /// "token", "fecha de vencimiento" o "no reconoces esta operación", que darían falsos
    /// positivos en cualquier búsqueda por palabra clave.
    /// </summary>
    private static readonly string[] FooterMarkers =
    [
        "¿no reconoces", "si no reconoces", "si no hiciste esta operacion",
        "tu seguridad nos importa", "juntos somos mas seguros", "el bcp nunca",
        "recuerda que, por ningun medio", "vas a comprar por internet",
        "realiza mas operaciones como esta", "por tu seguridad, te notificaremos",
        "este correo no admite respuestas", "en interbank, nunca te pediremos",
        "por tu seguridad, bbva te informa", "el equipo bbva",
    ];

    /// <summary>Dinero que entra, o correos que no son movimientos.</summary>
    private static readonly string[] NonExpenseMarkers =
    [
        "extorno", "anulacion", "anulado", "reverso", "reversa", "devolucion", "rechazad",
        "recibiste", "te yapearon", "monto recibido", "abono a tu cuenta", "ingreso a tu cuenta",
        "codigo de verificacion", "clave temporal", "estado de cuenta",
    ];

    /// <summary>
    /// Movimientos entre cuentas propias (pagar tu propia tarjeta). No son un gasto: los consumos
    /// de esa tarjeta ya se registraron uno por uno cuando ocurrieron.
    /// </summary>
    private static readonly string[] SelfPaymentMarkers =
    [
        "tarjeta propia", "tarjetas propias", "cuenta propia", "cuentas propias",
        "entre mis cuentas", "pago a tu tarjeta",
    ];

    /// <summary>
    /// Un comercio o una persona son unas pocas palabras. Un valor más largo no es un nombre: es la
    /// etiqueta leída en medio de un párrafo.
    /// </summary>
    private const int MaxCounterpartyLength = 100;

    /// <summary>A quién se le pagó. Sin esto no hay gasto que registrar.</summary>
    private static readonly string[] CounterpartyLabels =
    [
        "comercio", "empresa", "nombre del beneficiario", "destinatario",
        "enviado a", "pagado a", "beneficiario", "establecimiento", "negocio",
    ];

    private static readonly string[] AmountLabels =
    [
        "monto de yapeo", "total del consumo", "monto pagado", "monto transferido",
        "importe transferido", "importe cargado", "moneda y monto", "monto y moneda",
        "monto", "importe",
    ];

    private static readonly string[] DateLabels =
    [
        "fecha y hora de la operacion", "fecha de la operacion", "fecha y hora", "fecha",
    ];

    /// <summary>
    /// Verbos que confirman una salida de dinero. Solo se consultan cuando no se encontró
    /// contraparte, para decidir entre "no es gasto" y "que lo mire el LLM".
    /// </summary>
    private static readonly string[] ConsumptionVerbs =
    [
        "consumo", "compra", "retiro", "disposicion de efectivo",
    ];

    /// <summary>
    /// Etiquetas junto a las que viene enmascarada la tarjeta con que se pagó ("Número de Tarjeta de
    /// Débito ************1234", "Tarjeta: ****1234", "terminada en *1234", y en Interbank "Cuenta
    /// cargo"). El número se busca solo cerca de ellas: una transferencia también trae enmascarada la
    /// cuenta del destinatario ("Enviado a Ana **** 1234"), que no es un medio de pago del usuario.
    /// </summary>
    private static readonly string[] CardNumberLabels =
    [
        "numero de tarjeta", "tarjeta", "terminada en", "cuenta cargo",
    ];

    private static readonly string[] CreditCardMarkers = ["tarjeta de credito", "tarjeta credito"];

    private static readonly string[] DebitCardMarkers = ["tarjeta de debito", "tarjeta debito"];

    /// <summary>
    /// Etiquetas conocidas del cuerpo. Sirven para cortar el valor de un campo cuando el correo
    /// pone varios pares etiqueta/valor en una misma línea (Yape hace justamente eso).
    /// </summary>
    private static readonly string[] KnownLabels =
    [
        "comercio", "empresa", "nombre del beneficiario", "celular del beneficiario", "beneficiario",
        "destinatario", "destino", "enviado a", "enviado por", "pagado a", "establecimiento", "negocio",
        "monto de yapeo", "total del consumo", "monto pagado", "monto transferido", "monto recibido",
        "importe transferido", "importe cargado", "importe abonado", "moneda y monto", "monto y moneda",
        "monto", "importe", "comision", "itf", "tipo de cambio",
        "fecha y hora de la operacion", "fecha y hora", "fecha", "hora",
        "numero de operacion", "n de operacion", "nº de operacion", "codigo de operacion",
        "tipo de pago", "tipo de operacion", "operacion realizada",
        "cuenta cargo", "cuenta de origen", "titular de la cuenta", "numero de tarjeta", "tarjeta",
        "moneda", "desde", "canal", "mensaje", "yapero", "tu numero de celular", "datos", "recibo",
    ];

    public virtual bool CanHandle(string from, string subject)
        => SenderDomains.Any(d => from.Contains(d, StringComparison.OrdinalIgnoreCase));

    public virtual ParsedBankTransaction? TryParse(string subject, string body, string localCurrency, DateTime receivedAt)
    {
        // La lectura recorre el texto por '\n'. EmailBodyExtractor ya normaliza los saltos de línea, pero la
        // plantilla no depende de eso (p. ej. los tests en un checkout de Windows traen CRLF).
        var text = $"{subject}\n{StripFooter(body)}".ReplaceLineEndings("\n");
        var search = ToSearchable(text);

        if (ContainsAny(search, NonExpenseMarkers))
            return NotAnExpense(receivedAt, localCurrency);

        if (ContainsAny(search, SelfPaymentMarkers))
            return NotAnExpense(receivedAt, localCurrency);

        var counterparty = FindFieldValue(text, search, CounterpartyLabels);
        if (counterparty is null)
        {
            // Sin contraparte no sabemos a quién se le pagó. Si tampoco hay un verbo de consumo,
            // es una constancia de movimiento entre cuentas propias y no se registra. Si lo hay
            // (p. ej. un retiro de cajero, que no tiene comercio), que lo resuelva el LLM.
            return ContainsAny(search, ConsumptionVerbs)
                ? null
                : NotAnExpense(receivedAt, localCurrency);
        }

        // La etiqueta apareció en un texto que no se recortó (un pie o una promoción nuevos) y el valor
        // se comió el resto de la línea. La plantilla no entiende este correo: que lo resuelva el LLM.
        if (counterparty.Length > MaxCounterpartyLength) return null;

        var amount = FindAmount(text, search);
        if (amount is null) return null;

        var currency = amount.Value.Currency ?? FindCurrency(text, search) ?? localCurrency;
        var date = FindDate(text, search) ?? receivedAt;

        return new ParsedBankTransaction(
            true, counterparty, amount.Value.Amount, date, currency, Bank, FindPaymentSource(text, search), FindTime(search));
    }

    /// <summary>
    /// Con qué se pagó. Por defecto, la tarjeta: el banco más los últimos 4 dígitos, que es lo que la
    /// distingue de las otras tarjetas del usuario. Si el correo no dice si es de crédito o de débito
    /// queda como <see cref="PaymentMethodType.Card"/> y el usuario la corrige una vez. Sin número de
    /// tarjeta no se adivina: el medio de pago es opcional.
    /// </summary>
    protected virtual PaymentSource? FindPaymentSource(string text, string search)
    {
        if (Occurrences(search, "plin").Any())
            return new PaymentSource($"{Bank}|plin".ToLowerInvariant(), $"Plin {Bank}", PaymentMethodType.Wallet);

        var last4 = FindCardLast4(text, search);
        if (last4 is null) return null;

        var (type, label) = ContainsAny(search, CreditCardMarkers) ? (PaymentMethodType.CreditCard, " Crédito")
            : ContainsAny(search, DebitCardMarkers) ? (PaymentMethodType.DebitCard, " Débito")
            : (PaymentMethodType.Card, string.Empty);

        return new PaymentSource($"{Bank}|{last4}".ToLowerInvariant(), $"{Bank}{label} ••{last4}", type);
    }

    protected static string? FindCardLast4(string text, string search)
    {
        foreach (var label in CardNumberLabels)
        {
            foreach (var start in Occurrences(search, label))
            {
                var from = start + label.Length;
                var match = MaskedCardRegex().Match(text[from..Math.Min(text.Length, from + 80)]);
                if (match.Success) return match.Groups["last4"].Value;
            }
        }

        return null;
    }

    private ParsedBankTransaction NotAnExpense(DateTime receivedAt, string localCurrency)
        => new(false, string.Empty, 0, receivedAt, localCurrency, Bank);

    private static bool ContainsAny(string search, string[] markers)
        => markers.Any(m => search.Contains(m, StringComparison.Ordinal));

    /// <summary>
    /// El pie se busca solo en el cuerpo. El asunto de Yape ("Por tu seguridad, te notificaremos por
    /// cada yapeo que realices") contiene un marcador: si se buscara también ahí, el pie "empezaría" en
    /// la posición 0, no se recortaría nada y las etiquetas se leerían también en el texto legal.
    /// </summary>
    private static string StripFooter(string body)
    {
        var search = ToSearchable(body);
        var cut = FooterMarkers
            .Select(m => search.IndexOf(m, StringComparison.Ordinal))
            .Where(i => i >= 0)
            .DefaultIfEmpty(body.Length)
            .Min();

        return body[..cut];
    }

    /// <summary>
    /// Minúsculas y sin tildes, conservando la longitud para que los índices sirvan sobre el
    /// texto original.
    /// </summary>
    private static string ToSearchable(string text)
    {
        var chars = new char[text.Length];
        for (var i = 0; i < text.Length; i++)
        {
            var c = char.ToLowerInvariant(text[i]);
            chars[i] = c switch
            {
                'á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u',
                'ü' => 'u', 'ñ' => 'n', ' ' => ' ',
                _ => c,
            };
        }
        return new string(chars);
    }

    /// <summary>
    /// Valor de la primera etiqueta de la lista que aparezca en el texto. El valor puede venir en
    /// la misma línea o en la siguiente, y se corta al toparse con la siguiente etiqueta conocida.
    /// </summary>
    private static string? FindFieldValue(string text, string search, string[] labels)
    {
        foreach (var label in labels)
        {
            foreach (var start in Occurrences(search, label))
            {
                var value = ReadValueAt(text, search, start + label.Length);
                if (value is { Length: >= 2 }) return value;
            }
        }
        return null;
    }

    private static IEnumerable<int> Occurrences(string search, string label)
    {
        var from = 0;
        while (true)
        {
            var idx = search.IndexOf(label, from, StringComparison.Ordinal);
            if (idx < 0) yield break;

            // Solo si la etiqueta empieza y termina en un límite de palabra: "monto" no debe
            // matchear dentro de "montos".
            var beforeOk = idx == 0 || !char.IsLetter(search[idx - 1]);
            var after = idx + label.Length;
            var afterOk = after >= search.Length || !char.IsLetter(search[after]);
            if (beforeOk && afterOk) yield return idx;

            from = idx + 1;
        }
    }

    private static string? ReadValueAt(string text, string search, int position)
    {
        var i = position;
        while (i < text.Length && (text[i] == ':' || text[i] == ' ' || text[i] == '\t' || text[i] == '*')) i++;

        // Etiqueta sola en su línea: el valor está en la siguiente.
        if (i < text.Length && text[i] == '\n')
        {
            while (i < text.Length && (text[i] == '\n' || text[i] == ' ' || text[i] == '*')) i++;
        }

        var lineEnd = text.IndexOf('\n', i);
        if (lineEnd < 0) lineEnd = text.Length;

        var segment = text[i..lineEnd];
        var segmentSearch = search[i..lineEnd];

        // Varios pares etiqueta/valor en la misma línea: cortar al llegar al siguiente.
        var cut = KnownLabels
            .Select(l => IndexOfLabel(segmentSearch, l))
            .Where(idx => idx > 0)
            .DefaultIfEmpty(-1)
            .Min();

        if (cut > 0) segment = segment[..cut];

        return Clean(segment);
    }

    private static int IndexOfLabel(string segmentSearch, string label)
        => Occurrences(segmentSearch, label).FirstOrDefault(-1);

    private static string? Clean(string value)
    {
        var cleaned = value.Trim().Trim('*', '.', ',', ';', ':', '-', '"', '(', ')').Trim();
        return cleaned.Length == 0 ? null : cleaned;
    }

    private static (decimal Amount, string? Currency)? FindAmount(string text, string search)
    {
        foreach (var label in AmountLabels)
        {
            foreach (var start in Occurrences(search, label))
            {
                var from = start + label.Length;
                var window = text[from..Math.Min(text.Length, from + 140)];

                var parsed = ParseAmount(window);
                if (parsed is not null) return parsed;
            }
        }

        // Sin etiqueta: muchos correos ya dicen el monto en la primera frase
        // ("Realizaste un consumo de S/ 6.50 ...").
        return ParseSymbolAmount(text);
    }

    private static (decimal Amount, string? Currency)? ParseAmount(string window)
        => ParseSymbolAmount(window) ?? ParseBareAmount(window);

    private static (decimal Amount, string? Currency)? ParseSymbolAmount(string window)
    {
        var match = SymbolAmountRegex().Match(window);
        if (!match.Success) return null;
        if (!TryParseDecimal(match.Groups["amount"].Value, out var amount)) return null;

        var symbol = match.Groups["symbol"].Value.ToUpperInvariant().Replace(".", string.Empty);
        var currency = symbol switch
        {
            "US$" or "USD" => "USD",
            "S/" or "PEN" => "PEN",
            _ => null, // "$" a secas es ambiguo: que decida la etiqueta Moneda.
        };

        return (amount, currency);
    }

    /// <summary>
    /// BBVA manda el monto sin símbolo ("Monto: 65.80") y la moneda en un campo aparte. Se exigen
    /// dos decimales para no confundirlo con un número de operación.
    /// </summary>
    private static (decimal Amount, string? Currency)? ParseBareAmount(string window)
    {
        var match = BareAmountRegex().Match(window);
        if (!match.Success) return null;
        return TryParseDecimal(match.Groups["amount"].Value, out var amount) ? (amount, null) : null;
    }

    private static bool TryParseDecimal(string raw, out decimal amount)
    {
        var normalized = raw.Replace(",", string.Empty);
        var ok = decimal.TryParse(normalized, NumberStyles.Number, CultureInfo.InvariantCulture, out amount);
        amount = Math.Abs(amount);
        return ok;
    }

    private static string? FindCurrency(string text, string search)
    {
        var value = FindFieldValue(text, search, ["moneda"]);
        if (value is null) return null;

        var normalized = ToSearchable(value);
        if (normalized.Contains("sol")) return "PEN";
        if (normalized.Contains("dolar") || normalized.Contains("usd") || normalized.Contains("us$")) return "USD";
        if (normalized.Contains("pen")) return "PEN";
        return null;
    }

    private static DateTime? FindDate(string text, string search)
    {
        foreach (var label in DateLabels)
        {
            foreach (var start in Occurrences(search, label))
            {
                var from = start + label.Length;
                var window = search[from..Math.Min(search.Length, from + 60)];

                var parsed = ParseDate(window);
                if (parsed is not null) return parsed;
            }
        }

        return ParseDate(search);
    }

    /// <summary>
    /// La hora de la operación, si el correo la dice: junto a la fecha ("Fecha y hora 15 de agosto de 2026 - 12:10 PM",
    /// "31 Jul 2026" y en la línea siguiente "08:58 AM"), en su propio campo ("Hora: 14:04:49") o en la frase ("el
    /// 05/10/2026 a las 14:22:21 horas"). Sin ella no se usa la de llegada del correo: el usuario la tomaría por la del
    /// consumo.
    /// </summary>
    private static TimeOnly? FindTime(string search)
    {
        foreach (var label in DateLabels.Append("hora"))
        {
            foreach (var start in Occurrences(search, label))
            {
                var from = start + label.Length;
                var time = ParseTime(search[from..Math.Min(search.Length, from + 60)]);
                if (time is not null) return time;
            }
        }

        var atMatch = AtTimeRegex().Match(search);
        return atMatch.Success ? ParseTime(atMatch.Value) : null;
    }

    private static TimeOnly? ParseTime(string window)
    {
        var match = TimeRegex().Match(window);
        if (!match.Success) return null;

        var hour = int.Parse(match.Groups["hour"].Value, CultureInfo.InvariantCulture);
        var minute = int.Parse(match.Groups["minute"].Value, CultureInfo.InvariantCulture);

        switch (match.Groups["meridiem"].Value)
        {
            case "a" when hour == 12: hour = 0; break;
            case "p" when hour < 12: hour += 12; break;
        }

        return hour < 24 && minute < 60 ? new TimeOnly(hour, minute) : null;
    }

    private static DateTime? ParseDate(string window)
    {
        var numeric = NumericDateRegex().Match(window);
        if (numeric.Success)
        {
            string[] formats = ["dd/MM/yyyy", "d/M/yyyy", "dd/MM/yy", "d/M/yy"];
            if (DateTime.TryParseExact(numeric.Value.Replace('-', '/'), formats,
                    CultureInfo.InvariantCulture, DateTimeStyles.None, out var date))
                return date;
        }

        var textual = TextualDateRegex().Match(window);
        if (textual.Success
            && int.TryParse(textual.Groups["day"].Value, out var day)
            && int.TryParse(textual.Groups["year"].Value, out var year)
            && MonthNumber(textual.Groups["month"].Value) is { } month)
        {
            try
            {
                return new DateTime(year, month, day);
            }
            catch (ArgumentOutOfRangeException)
            {
                return null;
            }
        }

        return null;
    }

    private static int? MonthNumber(string name) => name switch
    {
        "enero" or "ene" => 1,
        "febrero" or "feb" => 2,
        "marzo" or "mar" => 3,
        "abril" or "abr" => 4,
        "mayo" or "may" => 5,
        "junio" or "jun" => 6,
        "julio" or "jul" => 7,
        "agosto" or "ago" => 8,
        "setiembre" or "septiembre" or "set" or "sep" => 9,
        "octubre" or "oct" => 10,
        "noviembre" or "nov" => 11,
        "diciembre" or "dic" => 12,
        _ => null,
    };

    // "S/ 1,465.00" o "S/ 1465.00". Los miles con coma exigen al menos una coma: si no, "1465.00" se cortaba en
    // "146" (las primeras tres cifras ya eran un monto válido). Tampoco se corta antes de otra cifra.
    [GeneratedRegex(@"(?<symbol>US\$|S/\.?|\$|PEN|USD)\s*\**\s*(?<amount>\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?!\d)", RegexOptions.IgnoreCase)]
    private static partial Regex SymbolAmountRegex();

    [GeneratedRegex(@"(?<![\d.,/])(?<amount>\d{1,3}(?:,\d{3})*\.\d{2}|\d+\.\d{2})(?![\d.,/])")]
    private static partial Regex BareAmountRegex();

    // "************1234", "****1234", "**** 1234", "477289******1234", "*1234", y con X en Sip
    // ("XXXXXXXXXXXX1234"). Pegado a una letra no cuenta: "PAYU*1234" es parte del nombre de un comercio.
    [GeneratedRegex(@"(?<![A-Za-z*])(?:\*+|[Xx]{4,})\s?(?<last4>\d{4})(?!\d)")]
    private static partial Regex MaskedCardRegex();

    // Sobre el texto en minúsculas: "14:04:49", "12:10 pm", "07:54 PM", "11:42 p. m.". El a.m./p.m. va en la misma
    // línea: el salto puede traer otra etiqueta que empieza con "a" o "p".
    [GeneratedRegex(@"(?<![\d:])(?<hour>\d{1,2}):(?<minute>\d{2})(?::\d{2})?(?!\d)(?:[ \t]*(?<meridiem>[ap])\.?[ \t]?m\b\.?)?")]
    private static partial Regex TimeRegex();

    [GeneratedRegex(@"\ba las \d{1,2}:\d{2}(?::\d{2})?(?:[ \t]*[ap]\.?[ \t]?m\b\.?)?")]
    private static partial Regex AtTimeRegex();

    [GeneratedRegex(@"\b\d{1,2}[/-]\d{1,2}[/-]\d{4}\b")]
    private static partial Regex NumericDateRegex();

    // "5 de octubre de 2026", "5 oct. 2026" y, en Banco Falabella, "10-octubre-2026".
    [GeneratedRegex(@"\b(?<day>\d{1,2})(?:\s+|-)(?:de\s+)?(?<month>[a-z]{3,10})\.?,?(?:\s+|-)(?:de\s+)?(?<year>\d{4})\b")]
    private static partial Regex TextualDateRegex();
}
