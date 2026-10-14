using System.Text.RegularExpressions;
using CobraBotPro.Infrastructure.GmailManagement.Parsing;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.GmailServices;

/// <summary>
/// La guía web para conectar Gmail (MisGastosDiarios.Landing/conectar-gmail.html) trae escritos los correos de los
/// bancos que el usuario pega en «De» del filtro, porque son los mismos para todos. Si se suma una plantilla y no se
/// suman allá, a ese usuario no le llegan los correos del banco nuevo.
/// </summary>
public class GmailGuideTests
{
    [Fact]
    public void TheGuideHasTheSenderDomainsOfEveryTemplate()
    {
        var senderDomains = typeof(IBankEmailTemplate).Assembly.GetTypes()
            .Where(t => typeof(IBankEmailTemplate).IsAssignableFrom(t) && !t.IsAbstract)
            .SelectMany(t => ((IBankEmailTemplate)Activator.CreateInstance(t, nonPublic: true)!).SenderDomains)
            .Distinct();

        var guide = File.ReadAllText(GuidePath());
        var filter = Regex.Match(guide, """id="correos-bancos"[^>]*>([^<]+)<""").Groups[1].Value;

        filter.Split(" OR ").Should().BeEquivalentTo(senderDomains);
    }

    private static string GuidePath()
    {
        for (var dir = new DirectoryInfo(AppContext.BaseDirectory); dir is not null; dir = dir.Parent)
        {
            var path = Path.Combine(dir.FullName, "MisGastosDiarios.Landing", "conectar-gmail.html");
            if (File.Exists(path))
                return path;
        }

        throw new FileNotFoundException("No se encontró MisGastosDiarios.Landing/conectar-gmail.html");
    }
}
