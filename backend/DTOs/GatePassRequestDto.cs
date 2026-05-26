using System.ComponentModel.DataAnnotations;

namespace GatePassApi.DTOs;

public class GatePassRequestDto
{
    [Required(ErrorMessage = "StudentId is required")]
    [MaxLength(50)]
    public string StudentId { get; set; } = string.Empty;

    [Required(ErrorMessage = "RoomNumber is required")]
    [MaxLength(10)]
    public string RoomNumber { get; set; } = string.Empty;

    [Required(ErrorMessage = "Destination is required")]
    [MaxLength(250)]
    public string Destination { get; set; } = string.Empty;

    [Required(ErrorMessage = "OutboundAt is required")]
    public DateTime OutboundAt { get; set; }

    [Required(ErrorMessage = "InboundAt is required")]
    public DateTime InboundAt { get; set; }

    [Required(ErrorMessage = "PurposeCategory is required")]
    [MaxLength(50)]
    public string PurposeCategory { get; set; } = string.Empty;
}

public class RejectRequestDto
{
    [Required(ErrorMessage = "Rejection reason is mandatory")]
    [MaxLength(200)]
    public string RejectionReason { get; set; } = string.Empty;
}
