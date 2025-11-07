using System.Text.Json.Serialization;

namespace CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.Models;

public class GetAccountsReceivableByDebtorResponse
{
    [property: JsonPropertyName("account_receivable_id")]
    public int Id { get; set; }

    [property: JsonPropertyName("user_id")]
    public Guid UserId { get; set; }

    [property: JsonPropertyName("debtor_id")]
    public int DebtorId { get; set; }

    [property: JsonPropertyName("debtor_name")]
    public string DebtorName { get; set; } = string.Empty;

    [property: JsonPropertyName("description")]
    public string Description { get; set; } = string.Empty;

    [property: JsonPropertyName("amount")]
    public decimal Amount { get; set; }

    [property: JsonPropertyName("amount_paid")]
    public decimal AmountPaid { get; set; }

    [property: JsonPropertyName("balance")]
    public decimal Balance { get; set; }

    [property: JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; }

    [property: JsonPropertyName("due_date")]
    public DateOnly? DueDate { get; set; }

    [property: JsonPropertyName("paid")]
    public bool Paid { get; set; }
}