using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddIconToExpenseCategories : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Icon",
                table: "ExpenseSuperCategories",
                type: "character varying(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "pricetag");

            migrationBuilder.AddColumn<string>(
                name: "Icon",
                table: "ExpenseCategories",
                type: "character varying(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "pricetag");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Icon",
                table: "ExpenseSuperCategories");

            migrationBuilder.DropColumn(
                name: "Icon",
                table: "ExpenseCategories");
        }
    }
}
