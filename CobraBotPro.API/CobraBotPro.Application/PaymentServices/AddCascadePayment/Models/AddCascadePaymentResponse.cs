namespace CobraBotPro.Application.PaymentServices.AddCascadePayment.Models;

public class AddCascadePaymentResponse
{
    public int PaymentId { get; set; }
    public decimal TotalAmount { get; set; }
    public DateTime PaymentDate { get; set; }
    public List<ApplicationDetail> Applications { get; set; } = [];
}

public class ApplicationDetail
{
    public int AccountsReceivableId { get; set; }
    public string AccountDescription { get; set; } = string.Empty;
    public decimal AmountApplied { get; set; }
    public decimal RemainingBalance { get; set; }
}