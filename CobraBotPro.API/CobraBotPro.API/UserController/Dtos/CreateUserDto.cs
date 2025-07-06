namespace CobraBotPro.API.UserController.Dtos;

public class CreateUserDto
{
    public required string Email { get; init; }
    public required string FirstName { get; init; }
    public required string LastName { get; init; }
}
