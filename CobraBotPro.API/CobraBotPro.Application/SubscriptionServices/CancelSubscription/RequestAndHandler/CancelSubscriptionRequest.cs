using CobraBotPro.Application.SubscriptionServices.CancelSubscription.Models;
using MediatR;

namespace CobraBotPro.Application.SubscriptionServices.CancelSubscription.RequestAndHandler;

public record CancelSubscriptionRequest : IRequest<CancelSubscriptionResponse>;
