namespace CobraBotPro.Application.AgentServices.ChatService.Models;

public class DebtCreatedData
{
    public int DebtId { get; set; }
    public string DebtorName { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Description { get; set; } = string.Empty;
    public DateTime CreatedDate { get; set; }
}

public class DebtorCreatedData
{
    public int DebtorId { get; set; }
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string FullName => $"{FirstName} {LastName}";
}

public class DebtorAndDebtCreatedData
{
    public DebtorCreatedData Debtor { get; set; } = new();
    public DebtCreatedData Debt { get; set; } = new();
}

public class PaymentAddedData
{
    public int PaymentId { get; set; }
    public string DebtorName { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string PaymentType { get; set; } = string.Empty;
    public DateTime PaymentDate { get; set; }
    public List<PaymentApplicationData> Applications { get; set; } = new();
}

public class PaymentApplicationData
{
    public int AccountsReceivableId { get; set; }
    public decimal AmountApplied { get; set; }
    public string Description { get; set; } = string.Empty;
}

public class DebtorsListData
{
    public List<DebtorSummaryData> Debtors { get; set; } = new();
    public int TotalCount { get; set; }
}

public class DebtorSummaryData
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public decimal TotalDebt { get; set; }
    public int AccountsCount { get; set; }
}

public class DebtsListData
{
    public List<DebtSummaryData> Debts { get; set; } = new();
    public decimal TotalAmount { get; set; }
    public int TotalCount { get; set; }
}

public class DebtSummaryData
{
    public int Id { get; set; }
    public string DebtorName { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public decimal AmountPaid { get; set; }
    public decimal Balance { get; set; }
    public string Description { get; set; } = string.Empty;
    public DateTime CreatedDate { get; set; }
}

public class PaymentsListData
{
    public List<PaymentSummaryData> Payments { get; set; } = new();
    public decimal TotalAmount { get; set; }
    public int TotalCount { get; set; }
}

public class PaymentSummaryData
{
    public int Id { get; set; }
    public string DebtorName { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public DateTime PaymentDate { get; set; }
    public string PaymentType { get; set; } = string.Empty;
}