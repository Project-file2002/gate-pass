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

    public GatePassController(GatePassService service, ErrorLogger errorLogger)
    {
        _service = service;
        _errorLogger = errorLogger;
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
