namespace CobraBotPro.Domain.Common;
public class Result<TResult, TError>
{
    public TResult? Entity { get; private set; }

    public bool IsFailure { get; private set; }

    public TError? Error { get; private set; }

    public Result(TResult? entity, bool isFailure, TError? error)
    {
        Entity = entity;
        IsFailure = isFailure;
        Error = error;
    }
}

public static class Result
{
    public static Result<TValue, TError> Success<TValue, TError>(TValue value)
    {
        return new Result<TValue, TError>(value, false, default);
    }

    public static Result<TValue, TError> Failure<TValue, TError>(TError error)
    {
        return new Result<TValue, TError>(default, true, error);
    }
}

