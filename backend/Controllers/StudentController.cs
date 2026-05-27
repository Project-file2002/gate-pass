using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using GatePassApi.Data;
using GatePassApi.Models;
using GatePassApi.Services;

namespace GatePassApi.Controllers;

[ApiController]
[Route("api/student")]
public class StudentController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ErrorLogger _errorLogger;

    public StudentController(AppDbContext db, ErrorLogger errorLogger)
    {
        _db = db;
        _errorLogger = errorLogger;
    }

    public record BulkRowDto(
        string StudentId,
        string? Name,
        string? RoomNumber,
        string? Email,
        string? Phone,
        string? Course);

    public record BulkUploadDto(string? WardenId, List<BulkRowDto> Rows);

    [HttpGet]
    public async Task<ActionResult<List<Student>>> GetAll([FromQuery] string? wardenId = null)
    {
        var query = _db.Students.AsQueryable();
        if (!string.IsNullOrWhiteSpace(wardenId))
            query = query.Where(s => s.AddedByWardenId == wardenId);

        var students = await query
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync();

        return Ok(students);
    }

    [HttpGet("{studentId}")]
    public async Task<ActionResult<Student>> GetById(string studentId)
    {
        var student = await _db.Students.FindAsync(studentId);
        if (student is null) return NotFound(new { error = "Student not found." });
        return Ok(student);
    }

    [HttpGet("{studentId}/exists")]
    public async Task<ActionResult> Exists(string studentId)
    {
        var student = await _db.Students
            .Where(s => s.StudentId == studentId)
            .Select(s => new { s.StudentId, s.Name, s.RoomNumber, s.IsActive })
            .FirstOrDefaultAsync();

        if (student is null)
            return Ok(new { exists = false, active = false, student = (object?)null });

        return Ok(new
        {
            exists = true,
            active = student.IsActive,
            student
        });
    }

    [HttpPost("bulk")]
    public async Task<ActionResult> BulkUpload([FromBody] BulkUploadDto dto)
    {
        if (dto.Rows is null || dto.Rows.Count == 0)
            return BadRequest(new { error = "No rows provided." });

        var wardenId = (dto.WardenId ?? string.Empty).Trim();
        var rows = dto.Rows
            .Where(r => !string.IsNullOrWhiteSpace(r.StudentId))
            .Select(r => new BulkRowDto(
                r.StudentId.Trim(),
                r.Name?.Trim() ?? string.Empty,
                r.RoomNumber?.Trim() ?? string.Empty,
                r.Email?.Trim() ?? string.Empty,
                r.Phone?.Trim() ?? string.Empty,
                r.Course?.Trim() ?? string.Empty))
            .GroupBy(r => r.StudentId, StringComparer.OrdinalIgnoreCase)
            .Select(g => g.First())
            .ToList();

        if (rows.Count == 0)
            return BadRequest(new { error = "All rows missing Student ID." });

        var incomingIds = rows.Select(r => r.StudentId).ToList();
        var existing = await _db.Students
            .Where(s => incomingIds.Contains(s.StudentId))
            .ToDictionaryAsync(s => s.StudentId, StringComparer.OrdinalIgnoreCase);

        var inserted = 0;
        var updated = 0;
        var now = DateTime.UtcNow;

        foreach (var row in rows)
        {
            if (existing.TryGetValue(row.StudentId, out var current))
            {
                current.Name = string.IsNullOrEmpty(row.Name) ? current.Name : row.Name!;
                current.RoomNumber = string.IsNullOrEmpty(row.RoomNumber) ? current.RoomNumber : row.RoomNumber!;
                current.Email = string.IsNullOrEmpty(row.Email) ? current.Email : row.Email!;
                current.Phone = string.IsNullOrEmpty(row.Phone) ? current.Phone : row.Phone!;
                current.Course = string.IsNullOrEmpty(row.Course) ? current.Course : row.Course!;
                current.IsActive = true;
                updated++;
            }
            else
            {
                _db.Students.Add(new Student
                {
                    StudentId = row.StudentId,
                    Name = row.Name ?? string.Empty,
                    RoomNumber = row.RoomNumber ?? string.Empty,
                    Email = row.Email ?? string.Empty,
                    Phone = row.Phone ?? string.Empty,
                    Course = row.Course ?? string.Empty,
                    AddedByWardenId = wardenId,
                    IsActive = true,
                    CreatedAt = now
                });
                inserted++;
            }
        }

        await _db.SaveChangesAsync();

        await _errorLogger.LogWarningAsync(
            $"Student roster upload by warden '{wardenId}': {inserted} inserted, {updated} updated.",
            source: "StudentController.BulkUpload");

        return Ok(new
        {
            inserted,
            updated,
            total = rows.Count,
            message = $"{inserted} added, {updated} updated."
        });
    }

    [HttpDelete("{studentId}")]
    public async Task<ActionResult> Delete(string studentId)
    {
        var student = await _db.Students.FindAsync(studentId);
        if (student is null) return NotFound(new { error = "Student not found." });

        _db.Students.Remove(student);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Student removed.", studentId });
    }

    [HttpPatch("{studentId}/toggle")]
    public async Task<ActionResult<Student>> ToggleActive(string studentId)
    {
        var student = await _db.Students.FindAsync(studentId);
        if (student is null) return NotFound(new { error = "Student not found." });

        student.IsActive = !student.IsActive;
        await _db.SaveChangesAsync();
        return Ok(student);
    }
}
