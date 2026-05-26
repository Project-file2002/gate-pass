using System.Diagnostics;
using GatePassApi.Data;
using GatePassApi.Models;

namespace GatePassApi.Services;

public class ErrorLogger
{
    private readonly string _logFilePath;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<ErrorLogger> _logger;
    private readonly object _lock = new();

    public ErrorLogger(IConfiguration configuration, IServiceScopeFactory scopeFactory, ILogger<ErrorLogger> logger)
    {
        var logDir = configuration.GetValue<string>("Logging:File:Directory") ?? "logs";
        if (!Directory.Exists(logDir))
            Directory.CreateDirectory(logDir);

        _logFilePath = Path.Combine(logDir, $"error-{DateTime.UtcNow:yyyy-MM-dd}.log");
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    public async Task LogErrorAsync(Exception ex, string? requestPath = null, string? requestMethod = null, string? userAgent = null, string? ipAddress = null)
    {
        var logEntry = new ErrorLog
        {
            Timestamp = DateTime.UtcNow,
            Level = "ERROR",
            Message = ex.Message,
            StackTrace = ex.ToString(),
            Source = ex.Source,
            RequestPath = requestPath,
            RequestMethod = requestMethod,
            UserAgent = userAgent,
            IpAddress = ipAddress
        };

        // Write to file
        WriteToFile(logEntry);

        // Write to database
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.ErrorLogs.Add(logEntry);
            await db.SaveChangesAsync();
        }
        catch (Exception dbEx)
        {
            _logger.LogError(dbEx, "Failed to persist error log to database");
        }
    }

    public async Task LogWarningAsync(string message, string? source = null)
    {
        var logEntry = new ErrorLog
        {
            Timestamp = DateTime.UtcNow,
            Level = "WARN",
            Message = message,
            Source = source
        };

        WriteToFile(logEntry);

        try
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.ErrorLogs.Add(logEntry);
            await db.SaveChangesAsync();
        }
        catch (Exception dbEx)
        {
            _logger.LogError(dbEx, "Failed to persist warning log to database");
        }
    }

    private void WriteToFile(ErrorLog entry)
    {
        lock (_lock)
        {
            try
            {
                var line = $"[{entry.Timestamp:yyyy-MM-dd HH:mm:ss}] [{entry.Level}] {entry.Message}";
                if (!string.IsNullOrEmpty(entry.RequestPath))
                    line += $" | Path: {entry.RequestMethod} {entry.RequestPath}";
                if (!string.IsNullOrEmpty(entry.Source))
                    line += $" | Source: {entry.Source}";
                if (!string.IsNullOrEmpty(entry.StackTrace))
                    line += $"{Environment.NewLine}{entry.StackTrace}";

                line += Environment.NewLine + new string('-', 80) + Environment.NewLine;

                File.AppendAllText(_logFilePath, line);
            }
            catch (Exception fileEx)
            {
                _logger.LogError(fileEx, "Failed to write error log to file");
            }
        }
    }
}
