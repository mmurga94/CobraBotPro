using System.Text.Json.Serialization;

namespace CobraBotPro.Application.DebtorServices.GetDebtorsByUser.Models;
public class GetDebtorsByUserResponse
{
    [property: JsonPropertyName("debtor_id")]
    public int Id { get; init; }

    [property: JsonPropertyName("name")]
    public string Name { get; init; } = string.Empty;

    [property: JsonPropertyName("phone")]
    public string? Phone { get; init; }

    [property: JsonPropertyName("total_debt")]
    public decimal TotalDebt {  get; init; }
}
