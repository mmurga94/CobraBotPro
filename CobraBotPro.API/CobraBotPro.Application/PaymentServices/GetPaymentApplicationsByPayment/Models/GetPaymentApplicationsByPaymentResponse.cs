namespace CobraBotPro.Application.PaymentServices.GetPaymentApplicationsByPayment.Models;

public class GetPaymentApplicationsByPaymentResponse
{
    public int PaymentId { get; set; }
    public decimal PaymentTotalAmount { get; set; }
    public DateTime PaymentDate { get; set; }
    public string PaymentType { get; set; } = string.Empty;
    public string DebtorName { get; set; } = string.Empty;
    public List<PaymentApplicationDto> Applications { get; set; } = [];
}

public class PaymentApplicationDto
{
    public int AccountsReceivableId { get; set; }
    public decimal AmountApplied { get; set; }
    public string AccountsReceivableDescription { get; set; } = string.Empty;
}