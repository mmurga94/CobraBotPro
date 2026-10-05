using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddPaymentMethodToExpenseTemplates : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "PaymentMethodId",
                table: "ExpenseTemplates",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_ExpenseTemplates_PaymentMethodId",
                table: "ExpenseTemplates",
                column: "PaymentMethodId");

            migrationBuilder.AddForeignKey(
                name: "FK_ExpenseTemplates_PaymentMethods_PaymentMethodId",
                table: "ExpenseTemplates",
                column: "PaymentMethodId",
                principalTable: "PaymentMethods",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ExpenseTemplates_PaymentMethods_PaymentMethodId",
                table: "ExpenseTemplates");

            migrationBuilder.DropIndex(
                name: "IX_ExpenseTemplates_PaymentMethodId",
                table: "ExpenseTemplates");

            migrationBuilder.DropColumn(
                name: "PaymentMethodId",
                table: "ExpenseTemplates");
        }
    }
}
