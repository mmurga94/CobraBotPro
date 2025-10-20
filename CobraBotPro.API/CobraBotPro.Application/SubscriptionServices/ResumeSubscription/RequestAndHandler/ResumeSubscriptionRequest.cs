using CobraBotPro.Application.SubscriptionServices.ResumeSubscription.Models;
using MediatR;

namespace CobraBotPro.Application.SubscriptionServices.ResumeSubscription.RequestAndHandler;

public record ResumeSubscriptionRequest : IRequest<ResumeSubscriptionResponse>;
