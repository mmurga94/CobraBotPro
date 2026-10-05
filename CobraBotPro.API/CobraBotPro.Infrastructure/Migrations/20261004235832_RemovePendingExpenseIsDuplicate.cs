using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class RemovePendingExpenseIsDuplicate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsDuplicate",
                table: "PendingExpenses");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsDuplicate",
                table: "PendingExpenses",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }
    }
}
