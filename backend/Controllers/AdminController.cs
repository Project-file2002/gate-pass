using Microsoft.AspNetCore.Mvc;
using GatePassApi.Services;

namespace GatePassApi.Controllers;

[ApiController]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private readonly GatePassService _service;
    private readonly ErrorLogger _errorLogger;
    private readonly NotificationService _notificationService;

    public AdminController(GatePassService service, ErrorLogger errorLogger, NotificationService notificationService)
    {
        _service = service;
        _errorLogger = errorLogger;
        _notificationService = notificationService;
    }

    [HttpPost("reset")]
    public async Task<ActionResult> ResetDatabase()
    {
        var deletedCount = await _service.ResetDatabaseAsync();
        await _notificationService.ClearAllAsync();
        await _errorLogger.LogWarningAsync($"Database reset: {deletedCount} pass(es) deleted.", source: "AdminController.ResetDatabase");
        return Ok(new { message = $"Database reset complete. {deletedCount} pass(es) removed.", deletedCount, timestamp = DateTime.UtcNow });
    }

    [HttpPost("seed")]
    public async Task<ActionResult> SeedMockData([FromQuery] int count = 10)
    {
        if (count < 1 || count > 100)
            return BadRequest(new { error = "Count must be between 1 and 100." });

        var created = await _service.SeedMockDataAsync(count);

        // Light notification so the warden sees something happened
        await _notificationService.CreateAsync(
            "warden", "",
            "Demo Data Seeded",
            $"{created} mock outing request(s) added to the pending queue.",
            "info");

        return Ok(new
        {
            message = $"Created {created} mock pending pass(es).",
            created,
            requested = count,
            timestamp = DateTime.UtcNow
        });
    }
}
