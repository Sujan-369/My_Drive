using Sanchay.Core.Models;

namespace Sanchay.Core.Interfaces;

public interface IStorageQuotaService
{
    /// <summary>Would adding this many bytes keep the caller's org under its limit?</summary>
    Task<ServiceResult> EnsureCapacityAsync(long incomingBytes);
}