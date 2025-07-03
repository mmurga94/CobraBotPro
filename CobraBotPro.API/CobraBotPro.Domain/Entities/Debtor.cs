namespace CobraBotPro.Domain.Entities;

public class Debtor
{
    public Debtor(string firstName, string lastName)
    {
        FirstName = firstName;
        LastName = lastName;
    }

    private readonly List<AccountsReceivable> _accountsReceivables = [];

    public int Id { get; private set; }

    public string FirstName { get; private set; }

    public string LastName { get; private set; }

    public IReadOnlyCollection<AccountsReceivable> AccountsReceivables => _accountsReceivables.AsReadOnly();
}
