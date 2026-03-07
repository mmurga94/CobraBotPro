using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Domain.Entities;

public class Payment : IHasUserId
{
    private Payment() { }

    public int Id { get; private set; }
    
    public Guid UserId { get; set; }
    
    public int DebtorId { get; private set; }
    
    public decimal TotalAmount { get; private set; }
    
    public DateTime PaymentDate { get; private set; }
    
    public PaymentType Type { get; private set; }

    public string? Description { get; private set; }

    public ICollection<PaymentApplication> Applications { get; set; } = [];

    public Debtor Debtor { get; set; } = null!;

    public static Payment CreateCascade(int debtorId, decimal totalAmount, string? description = null)
    {
        return new Payment
        {
            DebtorId = debtorId,
            TotalAmount = totalAmount,
            PaymentDate = DateTime.UtcNow,
            Type = PaymentType.Cascade,
            Description = description
        };
    }

    public static Payment CreateDirect(int debtorId, decimal totalAmount, string? description = null)
    {
        return new Payment
        {
            DebtorId = debtorId,
            TotalAmount = totalAmount,
            PaymentDate = DateTime.UtcNow,
            Type = PaymentType.Direct,
            Description = description
        };
    }
}