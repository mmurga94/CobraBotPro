namespace CobraBotPro.Application.PaymentServices.GetPaymentsByDebtor.Models;

public class GetPaymentsByDebtorResponse
{
    public int DebtorId { get; set; }
    public string DebtorName { get; set; } = string.Empty;
    public List<PaymentSummaryDto> Payments { get; set; } = [];
}

public class PaymentSummaryDto
{
    public int PaymentId { get; set; }
    public decimal TotalAmount { get; set; }
    public DateTime PaymentDate { get; set; }
    public string PaymentType { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int ApplicationsCount { get; set; }
    public List<PaymentApplicationSummaryDto> Applications { get; set; } = [];
}

public class PaymentApplicationSummaryDto
{
    public int AccountsReceivableId { get; set; }
    public decimal AmountApplied { get; set; }
    public string AccountsReceivableDescription { get; set; } = string.Empty;
}