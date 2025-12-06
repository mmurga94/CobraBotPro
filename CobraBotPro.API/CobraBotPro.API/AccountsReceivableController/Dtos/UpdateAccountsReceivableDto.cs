namespace CobraBotPro.API.AccountsReceivableController.Dtos;

public class UpdateAccountsReceivableDto
{
    public required int Id { get; init; }
    public required string Description { get; init; }
    public required decimal Amount { get; init; }
    public DateOnly? DueDate { get; init; }
}
