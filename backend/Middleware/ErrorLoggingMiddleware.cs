using System.Diagnostics;
using System.Text;
using GatePassApi.Services;

namespace GatePassApi.Middleware;

public class ErrorLoggingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ErrorLoggingMiddleware> _logger;

    public ErrorLoggingMiddleware(RequestDelegate next, ILogger<ErrorLoggingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context, ErrorLogger errorLogger)
    {
        // Log request info for debugging in development
        if (context.RequestServices.GetRequiredService<IWebHostEnvironment>().IsDevelopment())
        {
            await LogRequestAsync(context);
        }

        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception occurred while processing {Method} {Path}",
                context.Request.Method, context.Request.Path);

            await errorLogger.LogErrorAsync(
                ex,
                requestPath: context.Request.Path,
                requestMethod: context.Request.Method,
                userAgent: context.Request.Headers.UserAgent,
                ipAddress: context.Connection.RemoteIpAddress?.ToString()
            );

            // Return a structured error response
            context.Response.StatusCode = StatusCodes.Status500InternalServerError;
            context.Response.ContentType = "application/json";

            var response = new
            {
                error = "An internal server error occurred.",
                requestId = Activity.Current?.Id ?? context.TraceIdentifier
            };

            await context.Response.WriteAsJsonAsync(response);
        }
    }

    private async Task LogRequestAsync(HttpContext context)
    {
        context.Request.EnableBuffering();
        var buffer = new byte[2048];
        var read = await context.Request.Body.ReadAsync(buffer, 0, buffer.Length);
        var body = Encoding.UTF8.GetString(buffer, 0, read);
        context.Request.Body.Position = 0;

        _logger.LogInformation("→ {Method} {Path} | Query: {Query} | Body: {Body}",
            context.Request.Method,
            context.Request.Path,
            context.Request.QueryString,
            body);
    }
}
