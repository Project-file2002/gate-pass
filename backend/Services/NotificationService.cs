using Microsoft.EntityFrameworkCore;
using GatePassApi.Data;
using GatePassApi.Models;

namespace GatePassApi.Services;

public class NotificationService
{
    private readonly AppDbContext _db;

    public NotificationService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<Notification> CreateAsync(string portal, string studentId, string title, string message, string type = "info")
    {
        var notification = new Notification
        {
            Portal = portal.ToLowerInvariant(),
            StudentId = studentId,
            Title = title,
            Message = message,
            Type = type,
            CreatedAt = DateTime.UtcNow,
            IsRead = false
        };

        _db.Notifications.Add(notification);
        await _db.SaveChangesAsync();
        return notification;
    }

    public async Task<List<Notification>> GetNotificationsAsync(string portal, string? studentId = null)
    {
        var query = _db.Notifications.AsQueryable();

        portal = portal.ToLowerInvariant();
        query = query.Where(n => n.Portal == portal);

        if (!string.IsNullOrEmpty(studentId) && (portal == "student" || portal == "parent"))
        {
            query = query.Where(n => n.StudentId == studentId);
        }

        return await query
            .OrderByDescending(n => n.CreatedAt)
            .Take(50) // Limit to last 50 notifications
            .ToListAsync();
    }

    public async Task<bool> MarkAsReadAsync(int notificationId)
    {
        var notif = await _db.Notifications.FindAsync(notificationId);
        if (notif == null) return false;

        notif.IsRead = true;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task MarkAllAsReadAsync(string portal, string? studentId = null)
    {
        portal = portal.ToLowerInvariant();
        var query = _db.Notifications.Where(n => n.Portal == portal && !n.IsRead);

        if (!string.IsNullOrEmpty(studentId) && (portal == "student" || portal == "parent"))
        {
            query = query.Where(n => n.StudentId == studentId);
        }

        var unread = await query.ToListAsync();
        foreach (var notif in unread)
        {
            notif.IsRead = true;
        }

        if (unread.Any())
        {
            await _db.SaveChangesAsync();
        }
    }

    public async Task ClearAllAsync()
    {
        _db.Notifications.RemoveRange(_db.Notifications);
        await _db.SaveChangesAsync();
    }
}
