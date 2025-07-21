using CobraBotPro.Application.Services;
using CobraBotPro.Application.UserServices.GetUser.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.UserServices.GetUser.RequestAndHandler;
public class GetUserHandler(IUserRepository userRepository, ICurrentUserService currentUserService)
    : IRequestHandler<GetUserRequest, GetUserResponse>
{
    public async Task<GetUserResponse> Handle(GetUserRequest request, CancellationToken cancellationToken)
    {
        User? user = await userRepository.GetUserByIdAsync(currentUserService.GetCurrentUserId());

        if (user is null)
        {
            throw new KeyNotFoundException($"User not found.");
        }

        return user.MapToResponseModel();
    }
}
