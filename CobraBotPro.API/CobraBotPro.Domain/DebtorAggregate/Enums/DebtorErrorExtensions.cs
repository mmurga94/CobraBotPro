namespace CobraBotPro.Domain.DebtorAggregate.Enums;
public static class DebtorErrorExtensions
{
    public static string GetMessage(this DebtorError error)
    {
        return error switch
        {
            DebtorError.InvalidName => "Name Shouldn't be empty",
            _ => "Invalid Entity"
        };
    }
}
