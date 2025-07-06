using CobraBotPro.Application.UserServices.GetUser.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.UserServices.GetUser.RequestAndHandler;
public class GetUserHandler(IUserRepository userRepository)
    : IRequestHandler<GetUserRequest, GetUserResponse>
{
    public async Task<GetUserResponse> Handle(GetUserRequest request, CancellationToken cancellationToken)
    {
        User? user = await userRepository.GetUserByIdAsync(request.Id);

        if (user is null)
        {
            throw new KeyNotFoundException($"User with ID {request.Id} not found.");
        }

        return user.MapToResponseModel();
    }
}
