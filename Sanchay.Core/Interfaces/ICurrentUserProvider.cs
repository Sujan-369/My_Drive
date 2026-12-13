namespace Sanchay.Core.Interfaces;

public interface ICurrentUserProvider
{
    Guid UserId { get; }
}