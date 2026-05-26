namespace GatePassApi.Models;

public static class PassStatus
{
    public const string Pending = "PENDING";
    public const string Approved = "APPROVED";
    public const string Rejected = "REJECTED";

    public static readonly string[] All = { Pending, Approved, Rejected };

    public static bool IsValid(string status)
        => Array.Exists(All, s => s == status);
}
