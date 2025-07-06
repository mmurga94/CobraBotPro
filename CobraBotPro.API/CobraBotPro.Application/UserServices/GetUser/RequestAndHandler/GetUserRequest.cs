using CobraBotPro.Application.UserServices.GetUser.Models;
using MediatR;

namespace CobraBotPro.Application.UserServices.GetUser.RequestAndHandler;
public class GetUserRequest : IRequest<GetUserResponse>
{
    public int Id { get; set; }
}
