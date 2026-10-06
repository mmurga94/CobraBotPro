using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddEmailForwardingAddresses : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "EmailForwardingAddresses",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    Token = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    LastEmailReceivedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    ConfirmationCode = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    ConfirmationUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    ConfirmationRequestedBy = table.Column<string>(type: "character varying(320)", maxLength: 320, nullable: true),
                    ConfirmationReceivedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EmailForwardingAddresses", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_EmailForwardingAddresses_Token",
                table: "EmailForwardingAddresses",
                column: "Token",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_EmailForwardingAddresses_UserId",
                table: "EmailForwardingAddresses",
                column: "UserId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "EmailForwardingAddresses");
        }
    }
}
