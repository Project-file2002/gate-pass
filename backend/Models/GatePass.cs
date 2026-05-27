using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GatePassApi.Models;

[Table("GatePasses")]
public class GatePass
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public int PassId { get; set; }

    [Required]
    [MaxLength(50)]
    public string StudentId { get; set; } = string.Empty;

    [Required]
    [MaxLength(10)]
    public string RoomNumber { get; set; } = string.Empty;

    [Required]
    [MaxLength(250)]
    public string Destination { get; set; } = string.Empty;

    [Required]
    public DateTime OutboundAt { get; set; }

    [Required]
    public DateTime InboundAt { get; set; }

    [Required]
    [MaxLength(50)]
    public string PurposeCategory { get; set; } = string.Empty;

    [Required]
    [MaxLength(20)]
    public string Status { get; set; } = PassStatus.Pending;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? ApprovedAt { get; set; }

    public DateTime? RejectedAt { get; set; }

    [MaxLength(200)]
    public string? RejectionReason { get; set; }

    public DateTime? CheckedOutAt { get; set; }

    public DateTime? CheckedInAt { get; set; }
}
