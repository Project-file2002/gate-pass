using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using GatePassApi.Data;
using GatePassApi.Models;
using GatePassApi.Services;

namespace GatePassApi.Controllers;

[ApiController]
[Route("api/warden")]
public class WardenController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ErrorLogger _errorLogger;

    public WardenController(AppDbContext db, ErrorLogger errorLogger)
    {
        _db = db;
        _errorLogger = errorLogger;
    }

    public record CreateWardenDto(string Name, string? Email, string? Phone, string? HostelBlock);
    public record LoginDto(string WardenId);

    [HttpGet]
    public async Task<ActionResult<List<Warden>>> GetAll()
    {
        var wardens = await _db.Wardens
            .OrderByDescending(w => w.CreatedAt)
            .ToListAsync();
        return Ok(wardens);
    }

    [HttpGet("{wardenId}")]
    public async Task<ActionResult<Warden>> GetById(string wardenId)
    {
        var warden = await _db.Wardens.FindAsync(wardenId);
        if (warden is null) return NotFound(new { error = "Warden not found." });
        return Ok(warden);
    }

    [HttpPost]
    public async Task<ActionResult<Warden>> Create([FromBody] CreateWardenDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return BadRequest(new { error = "Name is required." });

        var wardenId = await GenerateNextWardenIdAsync();

        var warden = new Warden
        {
            WardenId = wardenId,
            Name = dto.Name.Trim(),
            Email = (dto.Email ?? string.Empty).Trim(),
            Phone = (dto.Phone ?? string.Empty).Trim(),
            HostelBlock = (dto.HostelBlock ?? string.Empty).Trim(),
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        _db.Wardens.Add(warden);
        await _db.SaveChangesAsync();

        await _errorLogger.LogWarningAsync(
            $"Warden created: {wardenId} ({warden.Name})",
            source: "WardenController.Create");

        return CreatedAtAction(nameof(GetById), new { wardenId }, warden);
    }

    [HttpDelete("{wardenId}")]
    public async Task<ActionResult> Delete(string wardenId)
    {
        var warden = await _db.Wardens.FindAsync(wardenId);
        if (warden is null) return NotFound(new { error = "Warden not found." });

        _db.Wardens.Remove(warden);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Warden removed.", wardenId });
    }

    [HttpPatch("{wardenId}/toggle")]
    public async Task<ActionResult<Warden>> ToggleActive(string wardenId)
    {
        var warden = await _db.Wardens.FindAsync(wardenId);
        if (warden is null) return NotFound(new { error = "Warden not found." });

        warden.IsActive = !warden.IsActive;
        await _db.SaveChangesAsync();
        return Ok(warden);
    }

    [HttpPost("login")]
    public async Task<ActionResult> Login([FromBody] LoginDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.WardenId))
            return BadRequest(new { error = "Warden ID is required." });

        var warden = await _db.Wardens.FindAsync(dto.WardenId.Trim());
        if (warden is null)
            return Unauthorized(new { error = "Invalid Warden ID. Contact the admin to get registered." });

        if (!warden.IsActive)
            return Unauthorized(new { error = "Your account has been deactivated. Contact the admin." });

        return Ok(new
        {
            success = true,
            warden
        });
    }

    private async Task<string> GenerateNextWardenIdAsync()
    {
        // IDs look like WRD001, WRD002, ...
        var lastWarden = await _db.Wardens
            .Where(w => w.WardenId.StartsWith("WRD"))
            .OrderByDescending(w => w.WardenId)
            .FirstOrDefaultAsync();

        int next = 1;
        if (lastWarden is not null
            && int.TryParse(lastWarden.WardenId.Replace("WRD", string.Empty), out var parsed))
        {
            next = parsed + 1;
        }

        return $"WRD{next:D3}";
    }
}
