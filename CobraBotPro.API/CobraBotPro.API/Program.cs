using CobraBotPro.API.Middleware;
using CobraBotPro.Application.AccountsReceivableServices.CreateAccountsReceivable.RequestAndHandler;
using CobraBotPro.Infrastructure;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddMediatR(cfg => cfg.RegisterServicesFromAssemblyContaining<CreateAccountsReceivableRequest>());
builder.Services.ConfigureInfrastructure(builder.Configuration);

builder.Services.AddAuthorization();

byte[] bytes = Encoding.UTF8.GetBytes(builder.Configuration["Auth:JwtSecret"]!);

builder.Services.AddAuthentication().AddJwtBearer(options =>
{
    options.TokenValidationParameters = new()
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(bytes),
        ValidIssuer = builder.Configuration["Auth:ValidIssuer"],
        ValidAudience = builder.Configuration["Auth:ValidAudience"],
    };
});

string allowedOrigin = builder.Configuration["FrontendOrigin"] ?? string.Empty;
builder.Services.AddCors(o => o.AddPolicy("frontendOnly", p =>
    p.WithOrigins(allowedOrigin)
     .AllowAnyHeader()
     .AllowAnyMethod()
));

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(
            new System.Text.Json.Serialization.JsonStringEnumConverter());
    });
builder.Services.AddOpenApi();

builder.Services.AddHttpContextAccessor();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("frontendOnly");

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.UseMiddleware<UserContextMiddleware>();
app.UseMiddleware<ActiveSubscriptionMiddleware>();

app.MapControllers();

app.Run();
