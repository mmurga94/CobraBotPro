using CobraBotPro.API.UserController.QueryParams;
using CobraBotPro.Application.UserServices.CreateUser.RequestAndHandler;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Infrastructure;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.UserController;

[Route("api/users")]
[ApiController]
public class UserController(CobraBotProDbContext dbContext, IMediator mediator)
    : ControllerBase
{
    [HttpGet]
    public IEnumerable<User> Get()
    {
        return dbContext.Users;
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] CreateUserQueryParam user)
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
