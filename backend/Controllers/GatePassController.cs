using Microsoft.AspNetCore.Mvc;
using GatePassApi.DTOs;
using GatePassApi.Services;

namespace GatePassApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GatePassController : ControllerBase
{
    private readonly GatePassService _service;
    private readonly ErrorLogger _errorLogger;
    private readonly NotificationService _notificationService;

    public GatePassController(GatePassService service, ErrorLogger errorLogger, NotificationService notificationService)
    {
        _service = service;
        _errorLogger = errorLogger;
        _notificationService = notificationService;
    }

    [HttpGet]
    public async Task<ActionResult<List<GatePassResponseDto>>> GetAll()
    {
        var passes = await _service.GetAllAsync();
        return Ok(passes);
    }

    [HttpGet("pending")]
    public async Task<ActionResult<List<GatePassResponseDto>>> GetPending()
    {
        var passes = await _service.GetPendingAsync();
        return Ok(passes);
    }

    [HttpGet("archived")]
    public async Task<ActionResult<List<GatePassResponseDto>>> GetArchived([FromQuery] string? studentId = null)
    {
        var passes = await _service.GetArchivedAsync(studentId);
        return Ok(passes);
    }

    [HttpGet("student/{studentId}")]
    public async Task<ActionResult<List<GatePassResponseDto>>> GetByStudent(string studentId)
    {
        var passes = await _service.GetByStudentAsync(studentId);
        return Ok(passes);
    }

    [HttpGet("student/{studentId}/active")]
    public async Task<ActionResult> GetActivePass(string studentId)
    {
        var pass = await _service.GetActivePassAsync(studentId);
        if (pass is null)
            return Ok(new { active = false, message = "No active pass found." });
        return Ok(new { active = true, pass });
    }

    [HttpGet("guard/active")]
    public async Task<ActionResult<List<GatePassResponseDto>>> GetGuardActivePasses()
    {
        var passes = await _service.GetGuardViewAsync();
        return Ok(passes);
    }

    [HttpGet("verify/{studentId}")]
    public async Task<ActionResult> VerifyPass(string studentId)
    {
        var pass = await _service.GetActiveApprovedPassAsync(studentId);
        if (pass is null)
        {
            await _errorLogger.LogWarningAsync(
                $"Guard verification failed: No approved pass for {studentId}",
                source: "GatePassController.VerifyPass");
            return Ok(new
            {
                verified = false,
                message = "No approved outing pass found for this student.",
                timestamp = DateTime.UtcNow
            });
        }

        await _notificationService.CreateAsync("student", studentId, "Outing Verified", $"Your gate pass to {pass.Destination} has been verified by the Security Guard.", "success");
        await _notificationService.CreateAsync("parent", studentId, "Outing Started", $"Your child {studentId} has successfully verified their gate pass and checked out of the hostel for {pass.Destination}.", "info");
        await _notificationService.CreateAsync("warden", studentId, "Student Checked Out", $"Student {studentId} has checked out of the gate for {pass.Destination}.", "info");

        return Ok(new
        {
            verified = true,
            message = "Approved outing pass verified successfully.",
            timestamp = DateTime.UtcNow,
            pass
        });
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<GatePassResponseDto>> GetById(int id)
    {
        var pass = await _service.GetByIdAsync(id);
        if (pass is null)
            return NotFound(new { error = $"Gate pass {id} not found." });
        return Ok(pass);
    }

    [HttpPost]
    public async Task<ActionResult<GatePassResponseDto>> Create([FromBody] GatePassRequestDto dto)
    {
        try
        {
            var pass = await _service.CreateAsync(dto);
            await _notificationService.CreateAsync("warden", pass.StudentId, "New Outing Request", $"Student {pass.StudentId} (Room {pass.RoomNumber}) requested an outing to {pass.Destination}.", "info");
            return CreatedAtAction(nameof(GetById), new { id = pass.PassId }, pass);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { error = ex.Message });
        }
    }

    [HttpPatch("{id:int}/approve")]
    public async Task<ActionResult<GatePassResponseDto>> Approve(int id)
    {
        try
        {
            var pass = await _service.ApproveAsync(id);
            await _notificationService.CreateAsync("student", pass.StudentId, "Outing Approved", $"Your outing request to {pass.Destination} has been approved by the Warden.", "success");
            await _notificationService.CreateAsync("parent", pass.StudentId, "Outing Approved", $"Outing request to {pass.Destination} for your child {pass.StudentId} has been approved.", "success");
            return Ok(pass);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPatch("{id:int}/reject")]
    public async Task<ActionResult<GatePassResponseDto>> Reject(int id, [FromBody] RejectRequestDto dto)
    {
        try
        {
            var pass = await _service.RejectAsync(id, dto.RejectionReason);
            await _notificationService.CreateAsync("student", pass.StudentId, "Outing Rejected", $"Your outing request to {pass.Destination} was rejected by the Warden. Reason: {dto.RejectionReason}", "error");
            return Ok(pass);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPost("{id:int}/checkout")]
    public async Task<ActionResult<GatePassResponseDto>> CheckOut(int id)
    {
        try
        {
            var pass = await _service.CheckOutAsync(id);

            await _notificationService.CreateAsync(
                "student", pass.StudentId, "Checked Out at Gate",
                $"You have been checked out by the Security Guard for your outing to {pass.Destination}.",
                "success");
            await _notificationService.CreateAsync(
                "parent", pass.StudentId, "Child Departed",
                $"Your child {pass.StudentId} has just left the hostel for {pass.Destination}.",
                "info");
            await _notificationService.CreateAsync(
                "warden", pass.StudentId, "Student Checked Out",
                $"Student {pass.StudentId} (Room {pass.RoomNumber}) checked out for {pass.Destination}.",
                "info");

            return Ok(pass);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPost("{id:int}/checkin")]
    public async Task<ActionResult<GatePassResponseDto>> CheckIn(int id)
    {
        try
        {
            var pass = await _service.CheckInAsync(id);

            await _notificationService.CreateAsync(
                "student", pass.StudentId, "Welcome Back",
                $"You have been checked back in at the gate. Outing to {pass.Destination} is now closed.",
                "success");
            await _notificationService.CreateAsync(
                "parent", pass.StudentId, "Child Returned",
                $"Your child {pass.StudentId} has returned to the hostel safely.",
                "success");
            await _notificationService.CreateAsync(
                "warden", pass.StudentId, "Student Returned",
                $"Student {pass.StudentId} (Room {pass.RoomNumber}) has been checked back in by the Security Guard.",
                "success");

            return Ok(pass);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpGet("logs")]
    public ActionResult GetLogs()
    {
        var logDir = Path.Combine(Directory.GetCurrentDirectory(), "logs");
        if (!Directory.Exists(logDir))
            return Ok(new { files = Array.Empty<string>() });

        var files = Directory.GetFiles(logDir, "*.log")
            .Select(f => new
            {
                name = Path.GetFileName(f),
                size = new FileInfo(f).Length,
                lastModified = System.IO.File.GetLastWriteTime(f)
            })
            .OrderByDescending(f => f.lastModified)
            .ToList();

        return Ok(new { files });
    }

    [HttpGet("logs/{fileName}")]
    public async Task<ActionResult> GetLogFile(string fileName)
    {
        var logDir = Path.Combine(Directory.GetCurrentDirectory(), "logs");
        var filePath = Path.Combine(logDir, fileName);

        if (!System.IO.File.Exists(filePath))
            return NotFound(new { error = "Log file not found." });

        var content = await System.IO.File.ReadAllTextAsync(filePath);
        var lines = content.Split(Environment.NewLine, StringSplitOptions.RemoveEmptyEntries);

        return Ok(new
        {
            fileName,
            totalLines = lines.Length,
            content = content.Length > 50000 ? content[..50000] + "\n... [truncated]" : content
        });
    }

}
