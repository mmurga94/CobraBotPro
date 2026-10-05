using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// Con qué se pagó un gasto: efectivo, una tarjeta, una cuenta o una billetera como Yape. Los que
/// aparecen en los correos del banco se crean solos; el usuario después les cambia el nombre o el tipo.
/// </summary>
public class PaymentMethod : IHasUserId
{
    private PaymentMethod() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public string Name { get; private set; } = string.Empty;

    public PaymentMethodType Type { get; private set; }

    /// <summary>
    /// Huella con la que la ingesta de correos reconoce este medio de pago la próxima vez (p. ej. el
    /// banco y los últimos 4 dígitos de la tarjeta). Null en los que creó el usuario.
    /// </summary>
    public string? MatchKey { get; private set; }

    public static PaymentMethod Create(string name, PaymentMethodType type, string? matchKey = null)
        => new() { Name = name, Type = type, MatchKey = matchKey };

    public void Update(string name, PaymentMethodType type) { Name = name; Type = type; }
}
