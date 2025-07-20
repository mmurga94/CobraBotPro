using System.Text.Json.Serialization;

namespace CobraBotPro.Application.AccountsReceivableServices.CreateAccountsReceivable.Model;
public class CreateAccountReceivableResponse
{
    [property: JsonPropertyName("account_id")]
    public int Id {  get; set; }
}
