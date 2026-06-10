using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddOnboardingExperimentStats : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "OnboardingExperimentStats",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Variant = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                    Viewed = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                    Converted = table.Column<int>(type: "integer", nullable: false, defaultValue: 0)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OnboardingExperimentStats", x => x.Id);
                });

            migrationBuilder.InsertData(
                table: "OnboardingExperimentStats",
                columns: new[] { "Id", "Variant" },
                values: new object[,]
                {
                    { 1, "a" },
                    { 2, "b" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_OnboardingExperimentStats_Variant",
                table: "OnboardingExperimentStats",
                column: "Variant",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "OnboardingExperimentStats");
        }
    }
}
