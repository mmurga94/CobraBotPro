using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddRevenueCatSubscription : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "RevenueCatSubscriptions",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    RevenueCatAppUserId = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    EntitlementIdentifier = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    ProductIdentifier = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    Store = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    OriginalPurchaseDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    LastSyncedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RevenueCatSubscriptions", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_RevenueCatSubscriptions_RevenueCatAppUserId",
                table: "RevenueCatSubscriptions",
                column: "RevenueCatAppUserId");

            migrationBuilder.CreateIndex(
                name: "IX_RevenueCatSubscriptions_UserId",
                table: "RevenueCatSubscriptions",
                column: "UserId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "RevenueCatSubscriptions");
        }
    }
}
