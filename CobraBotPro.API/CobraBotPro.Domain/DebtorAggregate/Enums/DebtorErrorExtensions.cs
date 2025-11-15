namespace CobraBotPro.Domain.DebtorAggregate.Enums;
public static class DebtorErrorExtensions
{
    public static string GetMessage(this DebtorError error)
    {
        return error switch
        {
            DebtorError.InvalidName => "El nombre no debe estar vacío",
            _ => "Entidad inválida"
        };
    }
}
