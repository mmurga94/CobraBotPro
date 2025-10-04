namespace CobraBotPro.API.DebtorController.Dto;

public class CreateDebtorDto
{
    public required string Name { get; init; }
    public string? Phone { get; init; }
}