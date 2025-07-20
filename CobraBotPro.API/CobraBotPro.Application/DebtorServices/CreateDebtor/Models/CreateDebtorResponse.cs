using System.Text.Json.Serialization;

namespace CobraBotPro.Application.DebtorServices.CreateDebtor.Models;
public class CreateDebtorResponse
{
    [property: JsonPropertyName("debtor_id")]
    public int DebtorId { get; init; }
}
