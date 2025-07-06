using CobraBotPro.API.UserController.Dtos;
using CobraBotPro.Application.UserServices.CreateUser.RequestAndHandler;
using CobraBotPro.Application.UserServices.GetUser.Models;
using CobraBotPro.Application.UserServices.GetUser.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.UserController;

[Route("api/users")]
[ApiController]
public class UserController(IMediator mediator)
    : ControllerBase
{
    [HttpGet("{id}")]
    public async Task<GetUserResponse> GetUserByIdAsync(int id)
    {
        return await mediator.Send(new GetUserRequest { Id = id });
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] CreateUserDto user)
    {
        await mediator.Send(new CreateUserRequest
        {
            FirstName = user.FirstName,
            LastName = user.LastName,
            Email = user.Email
        });

        return NoContent();
    }
}
