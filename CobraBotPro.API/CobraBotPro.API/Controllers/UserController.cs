using CobraBotPro.Domain.Entities;
using CobraBotPro.Infrastructure;
using Microsoft.AspNetCore.Mvc;

// For more information on enabling Web API for empty projects, visit https://go.microsoft.com/fwlink/?LinkID=397860

namespace CobraBotPro.API.Controllers;

[Route("api/users")]
[ApiController]
public class UserController(CobraBotProDbContext dbContext)
    : ControllerBase
{
    [HttpGet]
    public IEnumerable<User> Get()
    {
        return dbContext.Users;
    }

    // GET api/<ValuesController>/5
    [HttpGet("{id}")]
    public string Get(int id)
    {
        return "value";
    }

    [HttpPost]
    public IActionResult Post([FromBody] User user)
    {
        if (user == null)
        {
            throw new ArgumentNullException(nameof(user), "User cannot be null");
        }
        dbContext.Users.Add(user);
        dbContext.SaveChanges();

        return NoContent();
    }

    // PUT api/<ValuesController>/5
    [HttpPut("{id}")]
    public void Put(int id, [FromBody] string value)
    {
    }

    // DELETE api/<ValuesController>/5
    [HttpDelete("{id}")]
    public void Delete(int id)
    {
    }
}
