using CobraBotPro.Application.Enums;

namespace CobraBotPro.Application.Common;
public class CommandResponse<T>
{
    public CommandResponse(bool isSuccess, T? data, string? message, ErrorType? errorType)
    {
        IsSuccess = isSuccess;
        Data = data;
        ErrorMessage = message;
        ErrorType = errorType;
    }

    public T? Data { get; private set; }

    public bool IsSuccess { get; private set; }

    public bool IsFailure => !IsSuccess;

    public string? ErrorMessage { get; private set; }

    public ErrorType? ErrorType { get; private set; }
}

public static class CommandResponse
{
    public static CommandResponse<TValue> Success<TValue>(TValue value)
    {
        return new CommandResponse<TValue>(true, value, default, null);
    }

    public static CommandResponse<TValue> Failure<TValue>(string error, ErrorType errorType)
    {
        return new CommandResponse<TValue>(false, default, error, errorType);
    }
}
