using CobraBotPro.Domain.DebtorAggregate;

namespace CobraBotPro.Domain.Entities;

public class User
{
    public User(string firstName, string lastName, string email)
    {
        FirstName = firstName;
        LastName = lastName;
        Email = email;
    }

    private readonly List<AccountsReceivable> _accountsReceivables = [];
    private readonly List<Debtor> _debtors = [];

    public int Id { get; private set; }

    public string FirstName { get; private set; }

    public string LastName { get; private set; }

    public string Email { get; private set; }

    public IReadOnlyCollection<AccountsReceivable> AccountsReceivables => _accountsReceivables.AsReadOnly();

    public IReadOnlyCollection<Debtor> Debtors => _debtors.AsReadOnly();
}
