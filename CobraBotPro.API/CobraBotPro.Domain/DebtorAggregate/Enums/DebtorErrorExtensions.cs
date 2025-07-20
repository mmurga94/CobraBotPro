namespace CobraBotPro.Domain.DebtorAggregate.Enums;
public static class DebtorErrorExtensions
{
    public static string GetMessage(this DebtorError error)
    {
        return error switch
        {
            DebtorError.InvalidFirstName => "First Shouldn't be empty",
            DebtorError.InvalidLastName => "Last Name shouldn't be empty",
            _ => string.Empty
        };
    }
}
