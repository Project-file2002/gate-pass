using Microsoft.EntityFrameworkCore;
using GatePassApi.Data;
using GatePassApi.Middleware;
using GatePassApi.Services;

var builder = WebApplication.CreateBuilder(args);

// ── Services ──────────────────────────────────────────────

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddScoped<GatePassService>();
builder.Services.AddScoped<NotificationService>();
builder.Services.AddSingleton<ErrorLogger>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

var app = builder.Build();

// ── Middleware Pipeline (CORS first for preflight) ────────

app.UseCors("AllowReactApp");

app.UseMiddleware<ErrorLoggingMiddleware>();

app.MapControllers();

// ── Auto-migrate database on startup ─────────────────────
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    try
    {
        db.Database.EnsureCreated();

        // Create Notifications table if it doesn't exist (EnsureCreated won't add new tables to existing DB)
        db.Database.ExecuteSqlRaw(@"
            IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Notifications')
            BEGIN
                CREATE TABLE [Notifications] (
                    [NotificationId] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
                    [Portal] NVARCHAR(20) NOT NULL,
                    [StudentId] NVARCHAR(50) NOT NULL DEFAULT '',
                    [Title] NVARCHAR(100) NOT NULL,
                    [Message] NVARCHAR(500) NOT NULL,
                    [Type] NVARCHAR(20) NOT NULL DEFAULT 'info',
                    [CreatedAt] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                    [IsRead] BIT NOT NULL DEFAULT 0
                );
            END
        ");

        // Add CheckedOutAt / CheckedInAt columns to GatePasses if they don't exist yet
        db.Database.ExecuteSqlRaw(@"
            IF COL_LENGTH('GatePasses', 'CheckedOutAt') IS NULL
                ALTER TABLE [GatePasses] ADD [CheckedOutAt] DATETIME NULL;
            IF COL_LENGTH('GatePasses', 'CheckedInAt') IS NULL
                ALTER TABLE [GatePasses] ADD [CheckedInAt] DATETIME NULL;
        ");

        // Wardens table (admin-managed)
        db.Database.ExecuteSqlRaw(@"
            IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Wardens')
            BEGIN
                CREATE TABLE [Wardens] (
                    [WardenId] NVARCHAR(20) NOT NULL PRIMARY KEY,
                    [Name] NVARCHAR(100) NOT NULL,
                    [Email] NVARCHAR(150) NOT NULL DEFAULT '',
                    [Phone] NVARCHAR(20) NOT NULL DEFAULT '',
                    [HostelBlock] NVARCHAR(100) NOT NULL DEFAULT '',
                    [IsActive] BIT NOT NULL DEFAULT 1,
                    [CreatedAt] DATETIME2 NOT NULL DEFAULT GETUTCDATE()
                );
            END
        ");

        // Students table (warden-managed, Excel-uploaded roster)
        db.Database.ExecuteSqlRaw(@"
            IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Students')
            BEGIN
                CREATE TABLE [Students] (
                    [StudentId] NVARCHAR(50) NOT NULL PRIMARY KEY,
                    [Name] NVARCHAR(100) NOT NULL DEFAULT '',
                    [RoomNumber] NVARCHAR(10) NOT NULL DEFAULT '',
                    [Email] NVARCHAR(150) NOT NULL DEFAULT '',
                    [Phone] NVARCHAR(20) NOT NULL DEFAULT '',
                    [Course] NVARCHAR(100) NOT NULL DEFAULT '',
                    [AddedByWardenId] NVARCHAR(20) NOT NULL DEFAULT '',
                    [IsActive] BIT NOT NULL DEFAULT 1,
                    [CreatedAt] DATETIME2 NOT NULL DEFAULT GETUTCDATE()
                );
            END
        ");
    }
    catch (Exception ex)
    {
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
        logger.LogWarning(ex, "Database auto-creation skipped (SQL Server may not be available yet). Run schema.sql manually.");
    }
}

app.Run();
