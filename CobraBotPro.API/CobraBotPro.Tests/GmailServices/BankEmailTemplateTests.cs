using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Infrastructure.GmailManagement;
using CobraBotPro.Infrastructure.GmailManagement.Parsing;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.GmailServices;

/// <summary>
/// Los cuerpos salen de correos reales de BCP, Interbank, BBVA, Yape, Diners Club, Banco Falabella y Sip, pasados por
/// EmailBodyExtractor y con los datos personales reemplazados. La estructura (etiquetas, saltos
/// de línea, símbolos de moneda, formatos de fecha) se conservó tal cual: es justamente lo que
/// las plantillas leen.
/// </summary>
public class BankEmailTemplateTests
{
    // 2026-08-16 19:04 UTC = 14:04 en Lima
    private static readonly DateTime Received = new(2026, 8, 16, 19, 4, 53, DateTimeKind.Utc);

    // Pie de página legal del BCP. Va en un test a propósito: contiene "token",
    // "fecha de vencimiento" y "no reconoces esta operación", que sin recortarlo harían
    // que se descartara cualquier consumo legítimo del banco.
    private const string BcpFooter = """
        ¿No reconoces esta operación?
        Comunícate inmediatamente con nosotros al
        (01) 311- 9898 anexo *911 para ayudarte a verificarla.
        Juntos somos más seguros
        El BCP nunca te solicitará datos confidenciales por correo, tales como tu clave secreta de cajero de 4 dígitos, número de tu tarjeta de débito o crédito, fecha de vencimiento, código CVV, código de validación OTP o clave Token.
        Nuestros e-mails no incluirán archivos adjuntos (a excepción del envío de los estados de cuenta).
        """;

    [Fact]
    public void Bcp_DebitCardPurchase_IsParsedIgnoringLegalFooter()
    {
        var result = new BcpTemplate().TryParse(
            "Realizaste un consumo con tu Tarjeta de Débito BCP - Servicio de Notificaciones BCP",
            $"""
            Hola Nombre Apellido,
            Realizaste un consumo de S/ 6.50 con tu Tarjeta de Débito BCP en IKF 000 CIUDAD 00.
            Por tu seguridad, te enviamos los datos de tu operación.
            Monto
            Total del consumo
            S/ 6.50
            Datos de la operación
            Operación realizada
            Consumo Tarjeta de Débito
            Fecha y hora
            15 de agosto de 2026 - 12:10 PM
            Número de Tarjeta de Débito
            ************0000
            Empresa
            IKF 000 CIUDAD 00
            Número de operación
            372373
            {BcpFooter}
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeTrue();
        // La hora que dice el correo: ayuda a recordar de qué fue el consumo.
        result.Time.Should().Be(new TimeOnly(12, 10));
        result.Amount.Should().Be(6.50m);
        result.Currency.Should().Be("PEN");
        result.Description.Should().Be("IKF 000 CIUDAD 00");
        result.Date.Should().Be(new DateTime(2026, 8, 15));
        result.Bank.Should().Be("BCP");
        result.PaymentSource.Should().Be(new PaymentSource("bcp|0000", "BCP Débito ••0000", PaymentMethodType.DebitCard));
    }

    [Fact]
    public void Bcp_TransferToThirdParty_ParsesThousandsAndAsteriskMarkup()
    {
        // Este correo sí trae text/plain, y viene con marcadores * de negrita.
        var result = new BcpTemplate().TryParse(
            "Constancia de Transferencia a Terceros BCP - Servicio de Notificaciones BCP",
            """
            Hola *Nombre Apellido,*
            Realizaste una transferencia de *S/ 1,500.00* desde tu *Clasica.*
            *Montos*
            Monto transferido *S/ 1,500.00* Tipo de cambio ** *Total cobrado al tipo de cambio* **
            *Datos de la operación*
            Operación realizada *Transferencia a terceros BCP* Fecha y hora *15 de Agosto de 2026 - 08:18 AM* Enviado a *Perez Gomez Ana L.*
            **** 0000
            Moneda Soles Desde *Clasica*
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeTrue();
        // La hora que dice el correo: ayuda a recordar de qué fue el consumo.
        result.Time.Should().Be(new TimeOnly(8, 18));
        result.Amount.Should().Be(1500.00m);
        result.Description.Should().Be("Perez Gomez Ana L");
        result.Date.Should().Be(new DateTime(2026, 8, 15));
        // El "**** 0000" es la cuenta del destinatario, no un medio de pago del usuario.
        result.PaymentSource.Should().BeNull();
    }

    [Fact]
    public void Bcp_PayingOwnCreditCard_IsNotAnExpense()
    {
        // Tiene contraparte ("Pagado a VISA Light") pero es plata que se mueve entre cuentas
        // propias: los consumos de esa tarjeta ya se registraron uno por uno.
        var result = new BcpTemplate().TryParse(
            "Constancia de Pago de Tarjeta de Crédito Propia - Servicio de Notificaciones BCP",
            """
            Hola Nombre Apellido,
            Realizaste un pago a tu tarjeta de S/ 70.00 desde tu Cuenta sueldo .
            Montos
            Monto pagado
            S/ 70.00
            Datos de la operación
            Operación realizada
            Pago de tarjeta propia BCP
            Fecha y hora
            06 de Agosto de 2026 - 12:11 PM
            Pagado a
            VISA Light
            **** 0000
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeFalse();
    }

    [Fact]
    public void Bcp_ReceivedYapeo_IsNotAnExpense()
    {
        var result = new BcpTemplate().TryParse(
            "Constancia de recepción de Yapeo a celular BCP - Servicio de Notificaciones BCP",
            """
            Hola Nombre Apellido,
            Recibiste un yapeo de S/ 10.00 de Perez Gomez Ana.
            Monto
            Monto recibido
            S/ 10.00
            Datos de la operación
            Operación realizada
            Yapeo a celular
            Enviado por
            Perez Gomez Ana
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeFalse();
    }

    [Fact]
    public void Bbva_Purchase_ReadsAmountWithoutSymbolAndCurrencyFromItsOwnField()
    {
        // BBVA manda el monto pelado y la moneda en un campo aparte.
        var result = new BbvaTemplate().TryParse(
            "Has realizado un consumo con tu tarjeta BBVA",
            """
            BBVA
            Hola, NOMBRE
            Has realizado el siguiente consumo:
            Comercio:
            IZI*BODEGA CENTRAL
            Monto:
            65.80
            Moneda:
            PEN
            Fecha:
            16/08/2026
            Hora:
            14:04:49
            Este se cargará a tu tarjeta terminada en *0000
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeTrue();
        // La hora que dice el correo: ayuda a recordar de qué fue el consumo.
        result.Time.Should().Be(new TimeOnly(14, 4));
        result.Amount.Should().Be(65.80m);
        result.Currency.Should().Be("PEN");
        // El asterisco es parte del nombre del comercio y no debe perderse.
        result.Description.Should().Be("IZI*BODEGA CENTRAL");
        result.Date.Should().Be(new DateTime(2026, 8, 16));
        // "tu tarjeta terminada en *0000": no dice si es de crédito o de débito.
        result.PaymentSource.Should().Be(new PaymentSource("bbva|0000", "BBVA ••0000", PaymentMethodType.Card));
    }

    [Fact]
    public void Bbva_PayingOwnCards_IsNotAnExpense()
    {
        var result = new BbvaTemplate().TryParse(
            "BBVA - Constancia Pago de Tarjetas propias",
            """
            BBVA
            Hola, Nombre Has realizado con éxito la operación:
            Pagar tarjetas propias
            Importe transferido
            S/ 68.89
            Comisión S/ 0.00
            ITF S/ 0.00
            Importe cargado S/ 68.89
            DETALLES DE LA OPERACIÓN
            Titular de la cuenta
            Nombre Apellido
            Tipo de operación
            Pagar tarjetas propias
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeFalse();
    }

    [Fact]
    public void Interbank_CreditCardPurchase_ParsesAmountWrittenAsSlashDot()
    {
        var result = new InterbankTemplate().TryParse(
            "Nombre Apellido, realizaste un consumo con tu Tarjeta Interbank Visa Infinite",
            """
            Interbank
            Nombre Apellido, realizaste un consumo con tu Tarjeta Interbank Visa Infinite
            Conoce el detalle:
            Tarjeta: ****0000
            Comercio:
            SUPERMERCADO SUR
            Monto:
            S/. 249.00
            Fecha:
            17/08/2026
            Hora:
            07:54 PM
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeTrue();
        // La hora que dice el correo: ayuda a recordar de qué fue el consumo.
        result.Time.Should().Be(new TimeOnly(19, 54));
        result.Amount.Should().Be(249.00m);
        result.Currency.Should().Be("PEN");
        result.Description.Should().Be("SUPERMERCADO SUR");
        result.Date.Should().Be(new DateTime(2026, 8, 17));
        // Visa Infinite es de crédito, pero el correo no lo dice: el usuario la corrige una vez.
        result.PaymentSource.Should().Be(new PaymentSource("interbank|0000", "Interbank ••0000", PaymentMethodType.Card));
    }

    [Fact]
    public void Interbank_RecurringChargeToCard_IsAnExpenseBecauseItHasAMerchant()
    {
        // El asunto dice "pago recurrente a tu Tarjeta", que suena a pagar la tarjeta, pero el
        // campo Comercio revela que es un cobro de un comercio: sí es un gasto.
        var result = new InterbankTemplate().TryParse(
            "Nombre Apellido, se ha realizado un pago recurrente a tu Tarjeta Interbank Visa Infinite",
            """
            Interbank
            Conoce el detalle:
            Tarjeta: ****0000
            Comercio:
            SPOTIFY ONLINE 4
            Monto:
            S/. 421.38
            Fecha:
            13/08/2026
            Hora:
            12:39 PM
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeTrue();
        result.Amount.Should().Be(421.38m);
        result.Description.Should().Be("SPOTIFY ONLINE 4");
    }

    [Fact]
    public void Interbank_ServicePayment_UsesEmpresaAsMerchant()
    {
        var result = new InterbankTemplate().TryParse(
            "Constancia de pago",
            """
            Interbank | Constancia de pago
            Código de operación
            0141055
            Fecha y hora
            31 Jul 2026
            08:58 AM
            Cuenta cargo
            Interbank Visa Infinite
            Soles
            477289******0000
            Empresa
            CLARO
            01 Pago por DNI
            Recibo 1
            S/ 31.90
            30/07
            Datos
            48404537
            Moneda y monto
            S/ 31.90
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeTrue();
        // La hora que dice el correo: ayuda a recordar de qué fue el consumo.
        result.Time.Should().Be(new TimeOnly(8, 58));
        result.Amount.Should().Be(31.90m);
        result.Description.Should().Be("CLARO");
        result.Date.Should().Be(new DateTime(2026, 7, 31));
        // La tarjeta viene en "Cuenta cargo" (477289******0000): misma huella que un consumo con ella.
        result.PaymentSource!.Key.Should().Be("interbank|0000");
    }

    [Fact]
    public void Interbank_Plin_ParsesAbbreviatedMonth()
    {
        var result = new InterbankTemplate().TryParse(
            "Constancia de Pago Plin",
            """
            Interbank | Constancia de Pago Plin
            Código de operación
            01871470
            Fecha y hora
            10 Ago 2026 01:27 AM
            Cuenta cargo
            Cuenta Simple
            Soles
            898 0000000000
            Destinatario
            Juan Perez Lopez
            Destino
            Plin
            Monto y moneda
            S/ 10.00
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeTrue();
        // La hora que dice el correo: ayuda a recordar de qué fue el consumo.
        result.Time.Should().Be(new TimeOnly(1, 27));
        result.Amount.Should().Be(10.00m);
        result.Description.Should().Be("Juan Perez Lopez");
        result.Date.Should().Be(new DateTime(2026, 8, 10));
        result.PaymentSource.Should().Be(new PaymentSource("interbank|plin", "Plin Interbank", PaymentMethodType.Wallet));
    }

    [Fact]
    public void Interbank_PayingOwnCreditCard_IsNotAnExpense()
    {
        // Mismo asunto que el pago de servicio, pero sin Empresa ni Destinatario: la plata fue a
        // una tarjeta propia. Sin contraparte no hay gasto que registrar.
        var result = new InterbankTemplate().TryParse(
            "Constancia de pago",
            """
            Interbank | Constancia de pago
            Código de operación
            0336245
            Fecha y hora
            06 Ago 2026
            12:15 PM
            Cuenta cargo
            Cuenta Simple
            Soles
            898 0000000000
            Tarjeta de crédito
            Interbank Visa Infinite
            Soles
            477289******0000
            Moneda y monto
            S/ 1,686.36
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeFalse();
    }

    [Fact]
    public void Yape_SentYapeo_ParsesLabelsPackedIntoOneLine()
    {
        // Yape pone varios pares etiqueta/valor en la misma línea, así que el valor hay que
        // cortarlo al llegar a la siguiente etiqueta.
        var result = new YapeTemplate().TryParse(
            "Por tu seguridad, te notificaremos por cada yapeo que realices",
            """
            *¡Hola, Nombre Ape*!*
            *¡Acabas de yapear exitosamente!*
            *Monto de yapeo**
            S/ 28.00
            Yapero Nombre Ape* Tu número de celular XXXXXXXXX000 Fecha y Hora de la operación 16 agosto 2026 - 11:42 p. m. Celular del Beneficiario XXXXXXXXX000 Nombre del Beneficiario Ana Tor* Nº de operación 30568019
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeTrue();
        // La hora que dice el correo: ayuda a recordar de qué fue el consumo.
        result.Time.Should().Be(new TimeOnly(23, 42));
        result.Amount.Should().Be(28.00m);
        result.Description.Should().Be("Ana Tor");
        result.Date.Should().Be(new DateTime(2026, 8, 16));
        result.PaymentSource.Should().Be(new PaymentSource("yape", "Yape", PaymentMethodType.Wallet));
    }

    [Fact]
    public void Yape_FooterIsCutAlthoughTheSubjectContainsOneOfItsMarkers()
    {
        // El asunto contiene "Por tu seguridad, te notificaremos", que es marcador de pie. Si eso
        // apagara el recorte, el "comercio" del texto legal le ganaría a "Nombre del Beneficiario"
        // y la descripción sería el resto del párrafo: con más de 500 caracteres no entra en la
        // columna y falla la ingesta entera. El pie es ilustrativo; lo que importa es ese "comercio".
        var result = new YapeTemplate().TryParse(
            "Por tu seguridad, te notificaremos por cada yapeo que realices",
            """
            *¡Hola, Nombre Ape*!*
            *¡Acabas de yapear exitosamente!*
            *Monto de yapeo**
            S/ 28.00
            Yapero Nombre Ape* Tu número de celular XXXXXXXXX000 Fecha y Hora de la operación 16 agosto 2026 - 11:42 p. m. Celular del Beneficiario XXXXXXXXX000 Nombre del Beneficiario Ana Tor* Nº de operación 30568019
            ¿No reconoces esta operación? Comunícate de inmediato al (01) 311-9898. Ahora puedes yapear en cualquier comercio que tenga el QR de Yape, pagar tus servicios de luz, agua, teléfono e internet, recargar tu celular, comprar entradas para conciertos y partidos, pedir un crédito al toque y enviar dinero a tus contactos de otros bancos y billeteras, todo sin efectivo, sin comisiones y en segundos. Yape es un servicio del Banco de Crédito del Perú, entidad supervisada por la Superintendencia de Banca, Seguros y AFP, y los yapeos están sujetos a los límites vigentes y a los términos y condiciones publicados en yape.com.pe y en la app.
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeTrue();
        result.Amount.Should().Be(28.00m);
        result.Description.Should().Be("Ana Tor");
    }

    [Fact]
    public void Yape_CounterpartyReadInTheMiddleOfAParagraph_FallsBackToTheLlm()
    {
        // Un texto que la plantilla no conoce (sin marcador de pie) trae "comercio" en medio de una
        // línea larga. Lo que sigue no es un nombre: mejor que el correo lo lea el LLM que guardar
        // el párrafo como descripción.
        var result = new YapeTemplate().TryParse(
            "Yapeo realizado",
            """
            *¡Acabas de yapear exitosamente!*
            *Monto de yapeo**
            S/ 28.00
            Nombre del Beneficiario Ana Tor* Nº de operación 30568019
            ¡Nuevo! Ahora puedes yapear en cualquier comercio que tenga el QR de Yape, pagar tus servicios favoritos y recargar tu celular sin efectivo, sin comisiones y en segundos.
            """,
            "PEN", Received);

        result.Should().BeNull();
    }

    [Fact]
    public void DinersClub_Purchase_ReadsMerchantAndAmountFromASentence()
    {
        // Sin pares etiqueta/valor: todo viene en una frase. El salto de línea después del
        // comercio viene así en el HTML del correo y es lo que separa el nombre del país (PE).
        var result = new DinersClubTemplate().TryParse(
            "Estimado Socio:",
            """
            Notificación de Transacción
            Estimado Socio:
            Le informamos que usted realizó un consumo el 05/10/2026 a las 14:22:21 horas en el comercio CHIFA FU WA
            PE por un importe de S/ 21.00. Si tuviera alguna consulta comuníquese con nosotros al (01)615.1111 o escríbanos a socios@dinersclub.com.pe
            Descargue la APP Diners Club Perú y disfrute de todos los beneficios que tenemos para usted.
            Atentamente,
            DINERS CLUB
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeTrue();
        // La hora que dice el correo: ayuda a recordar de qué fue el consumo.
        result.Time.Should().Be(new TimeOnly(14, 22));
        result.Amount.Should().Be(21.00m);
        result.Currency.Should().Be("PEN");
        result.Description.Should().Be("CHIFA FU WA");
        result.Date.Should().Be(new DateTime(2026, 10, 5));
        result.Bank.Should().Be("Diners Club");
        result.PaymentSource.Should().Be(new PaymentSource("diners club", "Diners Club", PaymentMethodType.CreditCard));
    }

    [Fact]
    public void DinersClub_AmountOverAThousandWithoutSeparator_IsReadWhole()
    {
        // Correo real (HTML) de un consumo de S/ 1465.00 que llegó como S/ 146: el monto se cortaba en los
        // primeros 3 dígitos cuando no trae coma de miles.
        var body = EmailBodyExtractor.Extract(null, """
            <!DOCTYPE html>
            <html lang="en">
               <head><title>Notificación de Transacción</title></head>
               <body>
                  <table role="presentation"><tr><td>
                     <p>Estimado Socio:</p>
                     <p style="text-align: justify;">Le informamos que usted realizó un consumo el 08/10/2026 a las 15:18:28 horas en el comercio VD+*MAR PICANTE        LI
                        PE  por un importe de S/ 1465.00. Si tuviera alguna consulta comuníquese con nosotros al (01)615.1111 o escríbanos a <b>socios@dinersclub.com.pe</b>
                     </p>
                     <p style="text-align: justify;">Descargue la APP Diners Club Perú y disfrute de todos los beneficios que tenemos para usted.</p>
                     <p style="text-align: justify;">Atentamente,</p>
                     <p>DINERS CLUB</p>
                  </td></tr></table>
               </body>
            </html>
            """);

        var result = new DinersClubTemplate().TryParse("Estimado Socio:", body, "PEN", Received);

        result.Should().NotBeNull();
        result!.Amount.Should().Be(1465.00m);
        result.Currency.Should().Be("PEN");
        result.Description.Should().Be("VD+*MAR PICANTE LI");
        result.Date.Should().Be(new DateTime(2026, 10, 8));
    }

    [Theory]
    [InlineData("S/ 1465.00", 1465.00, "PEN")]
    [InlineData("S/ 1,465.00", 1465.00, "PEN")]
    [InlineData("S/. 12500.5", 12500.5, "PEN")]
    [InlineData("US$ 2500.99", 2500.99, "USD")]
    [InlineData("S/ 21.00", 21.00, "PEN")]
    public void SymbolAmount_IsReadWholeWithOrWithoutThousandsSeparator(string amount, decimal expected, string currency)
    {
        var result = new DinersClubTemplate().TryParse(
            "Estimado Socio:",
            $"Le informamos que usted realizó un consumo el 05/10/2026 a las 14:22:21 horas en el comercio CHIFA FU WA\nPE por un importe de {amount}. Si tuviera alguna consulta comuníquese con nosotros.",
            "PEN", Received);

        result!.Amount.Should().Be(expected);
        result.Currency.Should().Be(currency);
    }

    [Fact]
    public void Falabella_CmrPurchase_ReadsHyphenatedDateAndDropsTheMerchantCode()
    {
        // El correo es solo HTML: cada par va en su línea, separado por <br/>.
        var body = EmailBodyExtractor.Extract(null, """
            <html><head><title>Banco falabella</title></head><body>
            <table><tr>
            <td height="61" width="691"><p style="font-size: 40px;">Hola Ana Pérez</p></td>
            </tr><tr>
            <td height="100" width="691"><p style="font-size: 23px;">Te informamos que se ha realizado un consumo con tu Tarjeta CMR, te adjuntamos el detalle:</p></td>
            </tr><tr>
            <td height="237" width="691"><p style="font-size: 23px;">Realizado por: Ana Pérez Gómez<br/>
            Tarjeta:  447410******1234<br/>
            Fecha: 10-octubre-2026<br/>
            Hora: 05:33<br/>
            Comercio: Smart Fit Peru           551138789999 Pe<br/>
            Monto: S/ 9.90 <br/>
            N&uacute;mero de operaci&oacute;n: 628310100382</p></td>
            </tr><tr>
            <td height="302"><p style="text-align:justify;"><strong>Información Importante:</strong><br/>
            Si compraste en comercios electrónicos (Fazil o Tottus.com entre otros), el monto de tu compra podría variar de acuerdo a la disponibilidad de los productos. Por ello, podrías recibir una nueva notificación con el monto final cuando la compra termine de ser procesada.<br/><br/>
            Puedes visualizar la compra a través de nuestros canales digitales APP Banco Falabella, Banca por internet, a través de nuestra Banca Telefónica 01 615-4300 o en nuestra Oficinas.<br/>
            </p></td>
            </tr></table>
            </body></html>
            """);

        var result = new FalabellaTemplate().TryParse("Notificación de Operaciones CMR", body, "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeTrue();
        // La hora que dice el correo: ayuda a recordar de qué fue el consumo.
        result.Time.Should().Be(new TimeOnly(5, 33));
        result.Description.Should().Be("Smart Fit Peru");
        result.Amount.Should().Be(9.90m);
        result.Currency.Should().Be("PEN");
        result.Date.Should().Be(new DateTime(2026, 10, 10));
        result.Bank.Should().Be("Banco Falabella");
        result.PaymentSource.Should().Be(new PaymentSource("banco falabella|1234", "CMR ••1234", PaymentMethodType.CreditCard));
    }

    [Fact]
    public void Sip_CreditCardPurchase_ReadsValuesBelowTheirLabelsAndTheCardMaskedWithX()
    {
        // Cada etiqueta y su valor van en celdas distintas: quedan en líneas separadas.
        var body = EmailBodyExtractor.Extract(null, """
            <table width="600" align="center">
              <tbody>
                <tr><td align="center"><div><p>
                  Hola, ANA.
                </p></div></td></tr>
                <tr><td align="center"><div><p>
                  <b style="font-size: 20px;">
                    Has realizado una transacci&oacute;n <br>
            con tu Tarjeta de Cr&eacute;dito Sip.
                  </b>
                </p></div></td></tr>
                <tr><td><table>
                  <tr><td style="padding: 15px 0;"><table width="100%">
                    <tr style="vertical-align: bottom;">
                      <td align="left">
                        Tarjeta Titular:
                      </td>
                      <td align="right">
                        XXXXXXXXXXXX5678
                      </td>
                    </tr>
                  </table></td></tr>
                  <tr><td style="padding: 15px 0;"><table width="100%">
                    <tr style="vertical-align: bottom;">
                      <td align="left">
                        Establecimiento:
                      </td>
                      <td align="right">
                        IKF 18 TRUJILLO 2
                      </td>
                    </tr>
                  </table></td></tr>
                  <tr><td style="padding: 15px 0;"><table width="100%">
                    <tr style="vertical-align: bottom;">
                      <td align="left">
                        Monto:
                      </td>
                      <td align="right">
                        S/. 44.70
                      </td>
                    </tr>
                  </table></td></tr>
                  <tr><td style="padding: 15px 0;"><table width="100%">
                    <tr style="vertical-align: bottom;">
                      <td align="left">
                       Fecha de operaci&oacute;n:
                      </td>
                      <td align="right">
                        09/10/2026 a las 14:40
                      </td>
                    </tr>
                  </table></td></tr>
                </table></td></tr>
                <tr><td align="center"><div>
                  Si no reconoces la operaci&oacute;n, comun&iacute;cate de inmediato al (01) 619-3100.
                </div></td></tr>
                <tr><td><p>
                  Para tu seguridad: <br>
            Sip jam&aacute;s solicitar&aacute; el n&uacute;mero, fecha de <br>
            vencimiento, CVV o claves de tu tarjeta, ni <br>
            pedir&aacute; que la entregues mediante visitas.
                </p></td></tr>
              </tbody>
            </table>
            """);

        var result = new SipTemplate().TryParse("Sip, realizaste un consumo con tu Tarjeta de Crédito Sip", body, "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeTrue();
        // La hora que dice el correo: ayuda a recordar de qué fue el consumo.
        result.Time.Should().Be(new TimeOnly(14, 40));
        result.Description.Should().Be("IKF 18 TRUJILLO 2");
        result.Amount.Should().Be(44.70m);
        result.Currency.Should().Be("PEN");
        result.Date.Should().Be(new DateTime(2026, 10, 9));
        result.Bank.Should().Be("Sip");
        result.PaymentSource.Should().Be(new PaymentSource("sip|5678", "Sip Crédito ••5678", PaymentMethodType.CreditCard));
    }

    [Fact]
    public void EmailWithoutTime_LeavesTheTimeEmptyInsteadOfUsingWhenItArrived()
    {
        var result = new BbvaTemplate().TryParse(
            "Has realizado un consumo",
            """
            Comercio:
            SUPERMERCADO SUR
            Monto:
            S/. 249.00
            Fecha:
            17/08/2026
            """,
            "PEN", Received);

        result.Should().NotBeNull();
        result!.IsExpense.Should().BeTrue();
        result.Time.Should().BeNull();
    }

    [Fact]
    public void Templates_MatchTheirRealSenders()
    {
        new BcpTemplate().CanHandle("BCP Notificaciones <notificaciones@notificacionesbcp.com.pe>", "").Should().BeTrue();
        new BbvaTemplate().CanHandle("BBVA <procesos@bbva.com.pe>", "").Should().BeTrue();
        new InterbankTemplate().CanHandle("Servicio al cliente <servicioalcliente@netinterbank.com.pe>", "").Should().BeTrue();
        new YapeTemplate().CanHandle("YAPE Notificaciones <notificaciones@yape.pe>", "").Should().BeTrue();
        new DinersClubTemplate().CanHandle("Avisos <avisos@dinersenlinea.pe>", "").Should().BeTrue();
        new FalabellaTemplate().CanHandle("\"Banco Falabella\" <notificaciones@pe.notificaciones.bancofalabella.com>", "").Should().BeTrue();
        new SipTemplate().CanHandle("Sip <no-reply@servicioalcliente.sip.pe>", "").Should().BeTrue();
    }

    [Fact]
    public void Templates_IgnoreOtherSenders()
    {
        const string from = "promociones@tiendaonline.com";

        new BcpTemplate().CanHandle(from, "Oferta").Should().BeFalse();
        new InterbankTemplate().CanHandle(from, "Oferta").Should().BeFalse();
        new BbvaTemplate().CanHandle(from, "Oferta").Should().BeFalse();
        new YapeTemplate().CanHandle(from, "Oferta").Should().BeFalse();
        new DinersClubTemplate().CanHandle(from, "Oferta").Should().BeFalse();
        new FalabellaTemplate().CanHandle(from, "Oferta").Should().BeFalse();
        new SipTemplate().CanHandle(from, "Oferta").Should().BeFalse();
    }
}
