using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.AccountServices.DeleteAccount.RequestAndHandler;

public class DeleteAccountHandler(
    IUserDataEraser userDataEraser,
    ISupabaseAdminService supabaseAdminService,
    ICurrentUserService currentUserService)
    : IRequestHandler<DeleteAccountRequest>
{
    public async Task Handle(DeleteAccountRequest request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.GetCurrentUserId();

        // Borra todos los datos del usuario (los global query filters acotan al usuario actual).
        await userDataEraser.EraseCurrentUserDataAsync(cancellationToken);

        // Elimina el usuario de Supabase Auth (requisito Apple 5.1.1-v).
        await supabaseAdminService.DeleteAuthUserAsync(userId, cancellationToken);
    }
}
