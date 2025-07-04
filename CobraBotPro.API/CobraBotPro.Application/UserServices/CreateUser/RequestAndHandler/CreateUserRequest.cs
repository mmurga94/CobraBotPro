using MediatR;

namespace CobraBotPro.Application.UserServices.CreateUser.RequestAndHandler;

public record CreateUserRequest : IRequest<Unit>
{
    public required string Email { get; init; }
    public required string FirstName { get; init; }
    public required string LastName { get; init; }
}
