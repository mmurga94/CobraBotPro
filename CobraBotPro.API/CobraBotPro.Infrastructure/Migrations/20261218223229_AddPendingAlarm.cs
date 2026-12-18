using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CobraBotPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddPendingAlarm : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "PendingAlarmEnabled",
                table: "UserSettings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "PendingAlarmLastRungAt",
                table: "UserSettings",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "PendingAlarmOffOn",
                table: "UserSettings",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "PendingAlarmSkippedOn",
                table: "UserSettings",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<TimeOnly>(
                name: "PendingAlarmTime",
                table: "UserSettings",
                type: "time without time zone",
                nullable: false,
                // Los valores de UserSettings.CreateDefault para las filas que ya existen.
                defaultValue: new TimeOnly(22, 0, 0));

            migrationBuilder.AddColumn<string>(
                name: "TimeZone",
                table: "UserSettings",
                type: "character varying(64)",
                maxLength: 64,
                nullable: false,
                defaultValue: "America/Lima");

            migrationBuilder.AddColumn<bool>(
                name: "HasOwnAlarm",
                table: "DeviceTokens",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PendingAlarmEnabled",
                table: "UserSettings");

            migrationBuilder.DropColumn(
                name: "PendingAlarmLastRungAt",
                table: "UserSettings");

            migrationBuilder.DropColumn(
                name: "PendingAlarmOffOn",
                table: "UserSettings");

            migrationBuilder.DropColumn(
                name: "PendingAlarmSkippedOn",
                table: "UserSettings");

            migrationBuilder.DropColumn(
                name: "PendingAlarmTime",
                table: "UserSettings");

            migrationBuilder.DropColumn(
                name: "TimeZone",
                table: "UserSettings");

            migrationBuilder.DropColumn(
                name: "HasOwnAlarm",
                table: "DeviceTokens");
        }
    }
}
