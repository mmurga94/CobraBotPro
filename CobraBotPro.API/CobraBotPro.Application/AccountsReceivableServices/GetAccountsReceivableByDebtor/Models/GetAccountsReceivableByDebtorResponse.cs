namespace CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.Models;

public class GetAccountsReceivableByDebtorResponse
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int DebtorId { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public decimal AmountPaid { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? DueDate { get; set; }
    public bool Paid { get; set; }
}