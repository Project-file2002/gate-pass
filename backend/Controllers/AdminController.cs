using Microsoft.AspNetCore.Mvc;
using GatePassApi.Services;

namespace GatePassApi.Controllers;

[ApiController]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private readonly GatePassService _service;
    private readonly ErrorLogger _errorLogger;

    public AdminController(GatePassService service, ErrorLogger errorLogger)
    {
        _service = service;
        _errorLogger = errorLogger;
    }

    [HttpPost("reset")]
    public async Task<ActionResult> ResetDatabase()
    {
        var deletedCount = await _service.ResetDatabaseAsync();
        await _errorLogger.LogWarningAsync($"Database reset: {deletedCount} pass(es) deleted.", source: "AdminController.ResetDatabase");
        return Ok(new { message = $"Database reset complete. {deletedCount} pass(es) removed.", deletedCount, timestamp = DateTime.UtcNow });
    }
}
