using CobraBotPro.Application.UserServices.GetUser.Models;
using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Application.UserServices.GetUser;
internal static class Mapper
{
    public static GetUserResponse MapToResponseModel(this User user)
    {
        return new GetUserResponse
        {
            Id = user.Id,
            FirstName = user.FirstName,
            LastName = user.LastName,
            Email = user.Email
        };
    }
}
