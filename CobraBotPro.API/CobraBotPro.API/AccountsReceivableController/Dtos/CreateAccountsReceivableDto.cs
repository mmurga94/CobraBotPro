namespace CobraBotPro.API.AccountsReceivableController.Dtos;

public class CreateAccountsReceivableDto
{
    public required int UserId { get; init; }
    public required int DebtorId { get; init; }
    public required string Description { get; init; }
    public required decimal Amount { get; init; }
    public DateTime? DueDate { get; init; }
}