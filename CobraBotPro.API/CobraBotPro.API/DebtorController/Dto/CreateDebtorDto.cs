namespace CobraBotPro.API.DebtorController.Dto;

public class CreateDebtorDto
{
    public required string FirstName { get; init; }
    public required string LastName { get; init; }
    public required int UserId { get; init; }
}