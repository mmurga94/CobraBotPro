using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.UserServices.CreateUser.RequestAndHandler;

public class CreateUserHandler(IUserRepository userRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateUserRequest, Unit>
{
    public async Task<Unit> Handle(CreateUserRequest request, CancellationToken cancellationToken)
    {
        User user = new(
            firstName: request.FirstName,
            lastName: request.LastName,
            email: request.Email
            );

        await userRepository.CreateUserAsync(user);
        await unitOfWork.SaveChangesAsync();

        return Unit.Value;
    }
}
