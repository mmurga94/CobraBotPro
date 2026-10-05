namespace CobraBotPro.API.ExpenseAnalystController.Dtos;

/// <param name="Question">Lo que quiere gastar, en sus palabras ("¿puedo ir a comer afuera hoy?").</param>
public record CheckSpendDto(string Question);
