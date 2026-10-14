using System.Text.RegularExpressions;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Infrastructure.GmailManagement.Parsing;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.GmailServices;

/// <summary>
/// La guía web para conectar Gmail (MisGastosDiarios.Landing/conectar-gmail.html) trae escritos los correos de los
/// bancos que el usuario pega en «De» del filtro, porque son los mismos para todos. Si se suma una plantilla y no se
/// suman allá, a ese usuario no le llegan los correos del banco nuevo. También muestra la dirección de Cerdito que
/// trae el enlace, si tiene la forma de las que crea el backend.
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

    [Fact]
    public void TheGuideShowsTheAddressesCerditoCreates()
    {
        var guide = File.ReadAllText(GuidePath());
        var pattern = Regex.Match(guide, @"const ADDRESS = /(.+)/\r?\n").Groups[1].Value;

        var addresses = Enumerable.Range(0, 100).Select(_ => $"{EmailForwardingAddress.Create().Token}@gastos.cerdito.app");

        pattern.Should().NotBeEmpty();
        addresses.Should().OnlyContain(address => Regex.IsMatch(address, pattern));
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
