using CobraBotPro.API.Middleware;
using CobraBotPro.Application.AgentServices;
using CobraBotPro.Application.UserServices.CreateUser.RequestAndHandler;
using CobraBotPro.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddMediatR(cfg => cfg.RegisterServicesFromAssemblyContaining<CreateUserRequest>());
builder.Services.ConfigureInfrastructure(builder.Configuration);
builder.Services.AddControllers();
builder.Services.AddOpenApi();

builder.Services.AddHttpContextAccessor();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseMiddleware<UserContextMiddleware>();

app.UseAuthorization();

app.MapControllers();

app.Run();
