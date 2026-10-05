using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddInitialSavings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "InitialSavings",
                table: "UserSettings",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "SavingsStartDate",
                table: "UserSettings",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "InitialSavings",
                table: "UserSettings");

            migrationBuilder.DropColumn(
                name: "SavingsStartDate",
                table: "UserSettings");
        }
    }
}
