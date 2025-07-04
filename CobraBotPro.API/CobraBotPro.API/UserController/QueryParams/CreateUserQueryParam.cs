namespace CobraBotPro.API.UserController.QueryParams;

public class CreateUserQueryParam
{
    public required string Email { get; init; }
    public required string FirstName { get; init; }
    public required string LastName { get; init; }
}
