namespace CobraBotPro.Application.Services;

public interface ICategoryAiAssignmentService
{
    Task<CategoryAssignment> AssignAsync(
        string categoryName,
        IReadOnlyList<string> availableIcons,
        IReadOnlyList<string> existingColors,
        IReadOnlyList<string> existingIcons,
        CancellationToken cancellationToken = default);
}

public record CategoryAssignment(string Icon, string Color);
