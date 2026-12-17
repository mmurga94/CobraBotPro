using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddBudgetKindsPoolsTransfersAndAlerts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Color",
                table: "Budgets",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Icon",
                table: "Budgets",
                type: "character varying(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Kind",
                table: "Budgets",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "Name",
                table: "Budgets",
                type: "character varying(60)",
                maxLength: 60,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "WeeklyAmount",
                table: "Budgets",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "BudgetAlerts",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    BudgetId = table.Column<int>(type: "integer", nullable: false),
                    Period = table.Column<int>(type: "integer", nullable: false),
                    PeriodStart = table.Column<DateOnly>(type: "date", nullable: false),
                    Level = table.Column<int>(type: "integer", nullable: false),
                    SentAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BudgetAlerts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BudgetAlerts_Budgets_BudgetId",
                        column: x => x.BudgetId,
                        principalTable: "Budgets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "BudgetPoolCategories",
                columns: table => new
                {
                    BudgetId = table.Column<int>(type: "integer", nullable: false),
                    PoolCategoriesId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BudgetPoolCategories", x => new { x.BudgetId, x.PoolCategoriesId });
                    table.ForeignKey(
                        name: "FK_BudgetPoolCategories_Budgets_BudgetId",
                        column: x => x.BudgetId,
                        principalTable: "Budgets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_BudgetPoolCategories_ExpenseCategories_PoolCategoriesId",
                        column: x => x.PoolCategoriesId,
                        principalTable: "ExpenseCategories",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "BudgetTransfers",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    Month = table.Column<DateOnly>(type: "date", nullable: false),
                    FromBudgetId = table.Column<int>(type: "integer", nullable: false),
                    ToBudgetId = table.Column<int>(type: "integer", nullable: false),
                    Amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BudgetTransfers", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BudgetTransfers_Budgets_FromBudgetId",
                        column: x => x.FromBudgetId,
                        principalTable: "Budgets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_BudgetTransfers_Budgets_ToBudgetId",
                        column: x => x.ToBudgetId,
                        principalTable: "Budgets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_BudgetAlerts_BudgetId_Period_PeriodStart_Level",
                table: "BudgetAlerts",
                columns: new[] { "BudgetId", "Period", "PeriodStart", "Level" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BudgetAlerts_UserId",
                table: "BudgetAlerts",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_BudgetPoolCategories_PoolCategoriesId",
                table: "BudgetPoolCategories",
                column: "PoolCategoriesId");

            migrationBuilder.CreateIndex(
                name: "IX_BudgetTransfers_FromBudgetId",
                table: "BudgetTransfers",
                column: "FromBudgetId");

            migrationBuilder.CreateIndex(
                name: "IX_BudgetTransfers_ToBudgetId",
                table: "BudgetTransfers",
                column: "ToBudgetId");

            migrationBuilder.CreateIndex(
                name: "IX_BudgetTransfers_UserId_Month",
                table: "BudgetTransfers",
                columns: new[] { "UserId", "Month" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BudgetAlerts");

            migrationBuilder.DropTable(
                name: "BudgetPoolCategories");

            migrationBuilder.DropTable(
                name: "BudgetTransfers");

            migrationBuilder.DropColumn(
                name: "Color",
                table: "Budgets");

            migrationBuilder.DropColumn(
                name: "Icon",
                table: "Budgets");

            migrationBuilder.DropColumn(
                name: "Kind",
                table: "Budgets");

            migrationBuilder.DropColumn(
                name: "Name",
                table: "Budgets");

            migrationBuilder.DropColumn(
                name: "WeeklyAmount",
                table: "Budgets");
        }
    }
}
