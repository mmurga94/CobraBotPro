namespace CobraBotPro.Application.PaymentServices.AddDirectPayment.Models;

public class AddDirectPaymentResponse
{
    public int PaymentId { get; set; }
    public decimal Amount { get; set; }
    public DateTime PaymentDate { get; set; }
    public int AccountsReceivableId { get; set; }
    public string AccountDescription { get; set; } = string.Empty;
    public decimal RemainingBalance { get; set; }
}