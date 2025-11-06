namespace CobraBotPro.Domain.RepositoryInterfaces.Params;

public class GetAccountsReceivableParams
{
    public DateOnly? DueDate { get; set; }

    public bool? IsPaid { get; set; }

    public List<int>? DebtorIds { get; set; }
}
