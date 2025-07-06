namespace CobraBotPro.Domain.Entities;

public class Debtor
{
    public Debtor(string firstName, string lastName, int userId)
    {
        FirstName = firstName;
        LastName = lastName;
        UserId = userId;
    }

    private readonly List<AccountsReceivable> _accountsReceivables = [];

    public int Id { get; private set; }

    public string FirstName { get; private set; }

    public string LastName { get; private set; }

    public int UserId { get; private set; }

    public User User { get; private set; } = null!;

    public IReadOnlyCollection<AccountsReceivable> AccountsReceivables => _accountsReceivables.AsReadOnly();
}
