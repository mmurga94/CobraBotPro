namespace CobraBotPro.Domain.DebtorAggregate.Enums;
public static class DebtorErrorExtensions
{
    public static string GetMessage(this DebtorError error)
    {
        return error switch
        {
            DebtorError.InvalidName => "First Shouldn't be empty",
            _ => string.Empty
        };
    }
}
