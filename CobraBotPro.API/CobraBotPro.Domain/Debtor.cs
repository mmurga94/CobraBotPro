namespace CobraBotPro.Domain;

public class Debtor
{
    public Debtor(string firstName, string lastName)
    {
        FirstName = firstName;
        LastName = lastName;
    }

    public int Id { get; private set; }

    public string FirstName { get; private set; }

    public string LastName { get; private set; }
}
