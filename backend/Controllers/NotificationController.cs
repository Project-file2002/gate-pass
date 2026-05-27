using Microsoft.AspNetCore.Mvc;
using GatePassApi.Services;
using GatePassApi.Models;

namespace GatePassApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class NotificationController : ControllerBase
{
    private readonly NotificationService _service;

    public NotificationController(NotificationService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<List<Notification>>> GetNotifications([FromQuery] string portal, [FromQuery] string? studentId = null)
    {
        if (string.IsNullOrEmpty(portal))
            return BadRequest(new { error = "Portal parameter is required." });

        var notifications = await _service.GetNotificationsAsync(portal, studentId);
        return Ok(notifications);
    }

    [HttpPost("{id:int}/read")]
    public async Task<ActionResult> MarkAsRead(int id)
    {
        var success = await _service.MarkAsReadAsync(id);
        if (!success)
            return NotFound(new { error = $"Notification {id} not found." });

        return Ok(new { message = $"Notification {id} marked as read." });
    }

    [HttpPost("read-all")]
    public async Task<ActionResult> MarkAllAsRead([FromQuery] string portal, [FromQuery] string? studentId = null)
    {
        if (string.IsNullOrEmpty(portal))
            return BadRequest(new { error = "Portal parameter is required." });

        await _service.MarkAllAsReadAsync(portal, studentId);
        return Ok(new { message = "All notifications marked as read." });
    }
}
