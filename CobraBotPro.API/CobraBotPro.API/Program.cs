using CobraBotPro.API.Middleware;
using CobraBotPro.Application.AccountsReceivableServices.CreateAccountsReceivable.RequestAndHandler;
using CobraBotPro.Infrastructure;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;
using System.Text;
using System.Threading.RateLimiting;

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

// Rate limiting para el endpoint público de extracción del onboarding (acota costo/abuso
// de la llamada de visión). Particionado por IP: 5 requests por minuto.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("demo-extract", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
            }));

    // El correo con los pasos para conectar Gmail: solo va al propio usuario, pero cada uno cuenta en Resend.
    // Particionado por usuario: 5 por hora alcanza para reenviárselo varias veces.
    options.AddPolicy("setup-steps", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? httpContext.User.FindFirst("sub")?.Value
                ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromHours(1),
                QueueLimit = 0,
            }));
});

var app = builder.Build();

// Aplica las migraciones pendientes al arrancar: cada deploy deja la base al día sin correr nada a mano.
// Si una falla, la API no arranca (mejor que atender con un esquema viejo). EF Core 9 bloquea la base
// mientras migra, así que varias instancias arrancando a la vez no chocan.
await using (var scope = app.Services.CreateAsyncScope())
{
    await scope.ServiceProvider.GetRequiredService<CobraBotProDbContext>().Database.MigrateAsync();
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("frontendOnly");

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.UseRateLimiter();

app.UseMiddleware<UserContextMiddleware>();
app.UseMiddleware<ActiveSubscriptionMiddleware>();

app.MapControllers();

app.Run();
