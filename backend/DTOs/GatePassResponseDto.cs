using GatePassApi.Models;

namespace GatePassApi.DTOs;

public class GatePassResponseDto
{
    public int PassId { get; set; }
    public string StudentId { get; set; } = string.Empty;
    public string RoomNumber { get; set; } = string.Empty;
    public string Destination { get; set; } = string.Empty;
    public DateTime OutboundAt { get; set; }
    public DateTime InboundAt { get; set; }
    public string PurposeCategory { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public DateTime? RejectedAt { get; set; }
    public string? RejectionReason { get; set; }
    public DateTime? CheckedOutAt { get; set; }
    public DateTime? CheckedInAt { get; set; }
    public bool CanEdit => Status == PassStatus.Pending;
    public bool IsCheckedOut => CheckedOutAt != null && CheckedInAt == null;
    public bool IsCompleted => CheckedInAt != null;

    public static GatePassResponseDto FromEntity(GatePass entity) => new()
    {
        PassId = entity.PassId,
        StudentId = entity.StudentId,
        RoomNumber = entity.RoomNumber,
        Destination = entity.Destination,
        OutboundAt = entity.OutboundAt,
        InboundAt = entity.InboundAt,
        PurposeCategory = entity.PurposeCategory,
        Status = entity.Status,
        CreatedAt = entity.CreatedAt,
        ApprovedAt = entity.ApprovedAt,
        RejectedAt = entity.RejectedAt,
        RejectionReason = entity.RejectionReason,
        CheckedOutAt = entity.CheckedOutAt,
        CheckedInAt = entity.CheckedInAt
    };
}
