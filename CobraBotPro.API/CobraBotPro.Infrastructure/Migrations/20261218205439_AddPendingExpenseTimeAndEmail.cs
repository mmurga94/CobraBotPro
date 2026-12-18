using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddPendingExpenseTimeAndEmail : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<TimeOnly>(
                name: "Time",
                table: "PendingExpenses",
                type: "time without time zone",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "PendingExpenseEmails",
                columns: table => new
                {
                    PendingExpenseId = table.Column<int>(type: "integer", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    From = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    Subject = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    ReceivedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Html = table.Column<string>(type: "text", nullable: true),
                    Text = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PendingExpenseEmails", x => x.PendingExpenseId);
                    table.ForeignKey(
                        name: "FK_PendingExpenseEmails_PendingExpenses_PendingExpenseId",
                        column: x => x.PendingExpenseId,
                        principalTable: "PendingExpenses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PendingExpenseEmails");

            migrationBuilder.DropColumn(
                name: "Time",
                table: "PendingExpenses");
        }
    }
}
