using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class addExpenseSuperCategories : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "SuperCategoryId",
                table: "ExpenseCategories",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ExpenseSuperCategories",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Color = table.Column<string>(type: "character varying(7)", maxLength: 7, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ExpenseSuperCategories", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ExpenseCategories_SuperCategoryId",
                table: "ExpenseCategories",
                column: "SuperCategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_ExpenseSuperCategories_UserId",
                table: "ExpenseSuperCategories",
                column: "UserId");

            migrationBuilder.AddForeignKey(
                name: "FK_ExpenseCategories_ExpenseSuperCategories_SuperCategoryId",
                table: "ExpenseCategories",
                column: "SuperCategoryId",
                principalTable: "ExpenseSuperCategories",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ExpenseCategories_ExpenseSuperCategories_SuperCategoryId",
                table: "ExpenseCategories");

            migrationBuilder.DropTable(
                name: "ExpenseSuperCategories");

            migrationBuilder.DropIndex(
                name: "IX_ExpenseCategories_SuperCategoryId",
                table: "ExpenseCategories");

            migrationBuilder.DropColumn(
                name: "SuperCategoryId",
                table: "ExpenseCategories");
        }
    }
}
