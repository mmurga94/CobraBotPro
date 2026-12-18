using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSplitTemplates : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SplitTemplates",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    ConsumptionDescription = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    MyAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SplitTemplates", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SplitTemplateParts",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    SplitTemplateId = table.Column<int>(type: "integer", nullable: false),
                    DebtorId = table.Column<int>(type: "integer", nullable: false),
                    Amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SplitTemplateParts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SplitTemplateParts_Debtors_DebtorId",
                        column: x => x.DebtorId,
                        principalTable: "Debtors",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_SplitTemplateParts_SplitTemplates_SplitTemplateId",
                        column: x => x.SplitTemplateId,
                        principalTable: "SplitTemplates",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SplitTemplateParts_DebtorId",
                table: "SplitTemplateParts",
                column: "DebtorId");

            migrationBuilder.CreateIndex(
                name: "IX_SplitTemplateParts_SplitTemplateId",
                table: "SplitTemplateParts",
                column: "SplitTemplateId");

            migrationBuilder.CreateIndex(
                name: "IX_SplitTemplates_UserId",
                table: "SplitTemplates",
                column: "UserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SplitTemplateParts");

            migrationBuilder.DropTable(
                name: "SplitTemplates");
        }
    }
}
