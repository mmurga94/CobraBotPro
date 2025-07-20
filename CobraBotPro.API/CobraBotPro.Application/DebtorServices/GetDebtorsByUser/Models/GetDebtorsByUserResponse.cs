using System.Text.Json.Serialization;

namespace CobraBotPro.Application.DebtorServices.GetDebtorsByUser.Models;
public class GetDebtorsByUserResponse
{
    [property: JsonPropertyName("debtor_id")]
    public int Id { get; set; }

    [property: JsonPropertyName("first_name")]
    public string FirstName { get; set; } = string.Empty;

    [property: JsonPropertyName("last_name")]
    public string LastName { get; set; } = string.Empty;
}
