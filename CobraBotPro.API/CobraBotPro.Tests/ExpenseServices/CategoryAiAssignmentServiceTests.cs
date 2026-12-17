using CobraBotPro.Infrastructure.Services;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.ExpenseServices;

/// <summary>
/// Cómo se lee la respuesta del modelo al asignar el icono de una categoría: la etiqueta genérica solo
/// queda cuando no hay ninguna propuesta válida.
/// </summary>
public class CategoryAiAssignmentServiceTests
{
    private static readonly string[] Icons =
    [
        "pricetag", "pricetag-outline", "pricetag-sharp",
        "woman", "woman-outline", "woman-sharp",
        "heart", "heart-outline", "heart-sharp",
        "logo-netflix",
    ];

    [Fact]
    public void Offers_one_variant_per_glyph()
    {
        CategoryAiAssignmentService.CandidateIcons(Icons)
            .Should().BeEquivalentTo(["pricetag", "woman", "heart", "logo-netflix"]);
    }

    [Fact]
    public void Takes_the_first_valid_proposal()
    {
        CategoryAiAssignmentService.PickIcon("""{"icons":["mother","woman","heart"],"color":"#f472b6"}""", Icons)
            .Should().Be("woman");
    }

    [Fact]
    public void Skips_the_generic_tag_when_there_is_another_option()
    {
        CategoryAiAssignmentService.PickIcon("""{"icons":["pricetag","heart"]}""", Icons)
            .Should().Be("heart");
    }

    [Theory]
    [InlineData("Woman", "woman")]
    [InlineData("ios-woman", "woman")]
    [InlineData("md-heart-outline", "heart-outline")]
    [InlineData("netflix", null)]
    public void Resolves_close_names(string proposal, string? expected)
    {
        CategoryAiAssignmentService.ResolveIcon(proposal, Icons).Should().Be(expected);
    }

    [Fact]
    public void Returns_null_when_nothing_is_usable()
    {
        CategoryAiAssignmentService.PickIcon("not json", Icons).Should().BeNull();
    }
}
