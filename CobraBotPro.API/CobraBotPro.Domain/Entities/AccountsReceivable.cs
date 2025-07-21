using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Extensions;

namespace CobraBotPro.Domain.Entities;

public class AccountsReceivable : IHasUserId
{
    public AccountsReceivable(int debtorId, string description, decimal amount, DateTime? dueDate)
    {
        DebtorId = debtorId;
        Description = description;
        Amount = amount;
        AmountPaid = 0m;
        CreatedAt = DateTime.UtcNow;
        DueDate = dueDate.EnsureUtc();
        Paid = false;
    }

    public int Id { get; private set; }

    public int UserId { get; set; }

    public int DebtorId { get; private set; }

    public string Description { get; private set; } = string.Empty;

    public decimal Amount { get; private set; }

    public decimal AmountPaid { get; private set; }

    public DateTime CreatedAt { get; private set; }

    public DateTime? DueDate { get; private set; }

    public bool Paid { get; private set; }
}
