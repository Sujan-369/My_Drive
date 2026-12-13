namespace Sanchay.Core.Interfaces;

public interface ICurrentOrganizationProvider
{
    Guid OrganizationId { get; }
}