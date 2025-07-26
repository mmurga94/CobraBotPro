using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class removeLastName : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FirstName",
                table: "Debtors");

            migrationBuilder.DropColumn(
                name: "LastName",
                table: "Debtors");

            migrationBuilder.AddColumn<string>(
                name: "Name",
                table: "Debtors",
                type: "character varying(55)",
                maxLength: 55,
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Name",
                table: "Debtors");

            migrationBuilder.AddColumn<string>(
                name: "FirstName",
                table: "Debtors",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "LastName",
                table: "Debtors",
                type: "character varying(35)",
                maxLength: 35,
                nullable: false,
                defaultValue: "");
        }
    }
}
