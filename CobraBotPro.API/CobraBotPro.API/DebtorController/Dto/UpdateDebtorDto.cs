namespace CobraBotPro.API.DebtorController.Dto;

public class UpdateDebtorDto
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string? Phone { get; set; }
}
