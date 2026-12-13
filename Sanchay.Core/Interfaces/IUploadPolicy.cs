using Sanchay.Core.Models;

namespace Sanchay.Core.Interfaces;

public interface IUploadPolicy
{
    UploadPolicyOptions Options { get; }

    ServiceResult Validate(string fileName, long sizeBytes);
}