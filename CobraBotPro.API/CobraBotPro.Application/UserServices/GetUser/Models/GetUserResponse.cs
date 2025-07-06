namespace CobraBotPro.Application.UserServices.GetUser.Models;
public record GetUserResponse
{
    public int Id { get; init; }

    public required string FirstName { get; init; }

    public required string LastName { get; init; }

    public required string Email { get; init; }
}
