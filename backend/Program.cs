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
    }
    catch (Exception ex)
    {
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
        logger.LogWarning(ex, "Database auto-creation skipped (SQL Server may not be available yet). Run schema.sql manually.");
    }
}

app.Run();
