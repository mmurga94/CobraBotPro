using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSuperCategoryBudgets : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Budgets_UserId_CategoryId",
                table: "Budgets");

            migrationBuilder.AlterColumn<int>(
                name: "CategoryId",
                table: "Budgets",
                type: "integer",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AddColumn<int>(
                name: "SuperCategoryId",
                table: "Budgets",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Budgets_SuperCategoryId",
                table: "Budgets",
                column: "SuperCategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_Budgets_UserId_CategoryId",
                table: "Budgets",
                columns: new[] { "UserId", "CategoryId" },
                unique: true,
                filter: "\"CategoryId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Budgets_UserId_SuperCategoryId",
                table: "Budgets",
                columns: new[] { "UserId", "SuperCategoryId" },
                unique: true,
                filter: "\"SuperCategoryId\" IS NOT NULL");

            migrationBuilder.AddForeignKey(
                name: "FK_Budgets_ExpenseSuperCategories_SuperCategoryId",
                table: "Budgets",
                column: "SuperCategoryId",
                principalTable: "ExpenseSuperCategories",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Budgets_ExpenseSuperCategories_SuperCategoryId",
                table: "Budgets");

            migrationBuilder.DropIndex(
                name: "IX_Budgets_SuperCategoryId",
                table: "Budgets");

            migrationBuilder.DropIndex(
                name: "IX_Budgets_UserId_CategoryId",
                table: "Budgets");

            migrationBuilder.DropIndex(
                name: "IX_Budgets_UserId_SuperCategoryId",
                table: "Budgets");

            migrationBuilder.DropColumn(
                name: "SuperCategoryId",
                table: "Budgets");

            migrationBuilder.AlterColumn<int>(
                name: "CategoryId",
                table: "Budgets",
                type: "integer",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "integer",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Budgets_UserId_CategoryId",
                table: "Budgets",
                columns: new[] { "UserId", "CategoryId" },
                unique: true);
        }
    }
}
