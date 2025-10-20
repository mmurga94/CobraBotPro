namespace CobraBotPro.Domain.RepositoryInterfaces.Params;

public class GetByDebtorIdParams
{
    public int DebtorId { get; set; }

    public DateOnly? DueDate { get; set; }

    public bool? IsPaid { get; set; }
}

