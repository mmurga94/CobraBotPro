using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

public class PaymentApplication : IHasUserId
{
    private PaymentApplication() { }

    public int Id { get; private set; }
    
    public Guid UserId { get; set; }
    
    public int PaymentId { get; private set; }
    
    public int AccountsReceivableId { get; private set; }
    
    public decimal AmountApplied { get; private set; }
    
    public DateTime AppliedAt { get; private set; }

    public Payment Payment { get; set; } = null!;
    
    public AccountsReceivable AccountsReceivable { get; set; } = null!;

    public static PaymentApplication Create(int paymentId, int accountsReceivableId, decimal amount)
    {
        return new PaymentApplication
        {
            PaymentId = paymentId,
            AccountsReceivableId = accountsReceivableId,
            AmountApplied = amount,
            AppliedAt = DateTime.UtcNow
        };
    }
}