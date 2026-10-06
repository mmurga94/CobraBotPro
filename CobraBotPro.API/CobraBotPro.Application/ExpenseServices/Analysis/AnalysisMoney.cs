using System.Globalization;

namespace CobraBotPro.Application.ExpenseServices.Analysis;

/// <summary>Montos de los textos del tab Analizar, con el mismo formato que los muestra la app (S/1,234.50).</summary>
public static class AnalysisMoney
{
    private static readonly Dictionary<string, string> Symbols = new()
    {
        ["USD"] = "$", ["MXN"] = "MX$", ["PEN"] = "S/", ["COP"] = "$", ["ARS"] = "$", ["BRL"] = "R$",
        ["CLP"] = "$", ["BOB"] = "Bs.", ["UYU"] = "$U", ["PYG"] = "₲", ["GTQ"] = "Q", ["HNL"] = "L",
        ["NIO"] = "C$", ["CRC"] = "₡", ["DOP"] = "RD$", ["EUR"] = "€", ["GBP"] = "£",
    };

    public static string Format(decimal amount, string currency)
        => $"{(amount < 0 ? "-" : "")}{Symbols.GetValueOrDefault(currency, currency)}{Math.Abs(amount).ToString("N2", CultureInfo.InvariantCulture)}";
}
