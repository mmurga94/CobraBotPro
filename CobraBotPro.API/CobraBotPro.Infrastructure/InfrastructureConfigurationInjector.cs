using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace CobraBotPro.Infrastructure;

public static class InfrastructureConfigurationInjector
{
    public static IServiceCollection ConfigureInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<CobraBotProDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("db")));

        return services;
    }
}
