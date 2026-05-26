using Microsoft.EntityFrameworkCore;
using GatePassApi.Data;
using GatePassApi.DTOs;
using GatePassApi.Models;

namespace GatePassApi.Services;

public class GatePassService
{
    private readonly AppDbContext _db;
    private readonly ErrorLogger _errorLogger;

    public GatePassService(AppDbContext db, ErrorLogger errorLogger)
    {
        _db = db;
        _errorLogger = errorLogger;
    }

    public async Task<List<GatePassResponseDto>> GetAllAsync()
    {
        var passes = await _db.GatePasses
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync();

        return passes.Select(GatePassResponseDto.FromEntity).ToList();
    }

    public async Task<List<GatePassResponseDto>> GetPendingAsync()
    {
        var passes = await _db.GatePasses
            .Where(p => p.Status == PassStatus.Pending)
            .OrderBy(p => p.OutboundAt)
            .ToListAsync();

        return passes.Select(GatePassResponseDto.FromEntity).ToList();
    }

    public async Task<List<GatePassResponseDto>> GetArchivedAsync(string? studentId = null)
    {
        var query = _db.GatePasses
            .Where(p => p.Status != PassStatus.Pending);

        if (!string.IsNullOrEmpty(studentId))
            query = query.Where(p => p.StudentId == studentId);

        var passes = await query
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync();

        return passes.Select(GatePassResponseDto.FromEntity).ToList();
    }

    public async Task<List<GatePassResponseDto>> GetByStudentAsync(string studentId)
    {
        var passes = await _db.GatePasses
            .Where(p => p.StudentId == studentId)
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync();

        return passes.Select(GatePassResponseDto.FromEntity).ToList();
    }

    public async Task<GatePassResponseDto?> GetByIdAsync(int passId)
    {
        var pass = await _db.GatePasses.FindAsync(passId);
        return pass is null ? null : GatePassResponseDto.FromEntity(pass);
    }

    public async Task<GatePassResponseDto?> GetActiveApprovedPassAsync(string studentId)
    {
        // Guard verification: pass is valid if APPROVED and the return window hasn't closed
        var pass = await _db.GatePasses
            .Where(p => p.StudentId == studentId
                     && p.Status == PassStatus.Approved
                     && p.InboundAt >= DateTime.UtcNow)
            .OrderByDescending(p => p.ApprovedAt)
            .FirstOrDefaultAsync();

        return pass is null ? null : GatePassResponseDto.FromEntity(pass);
    }

    public async Task<GatePassResponseDto> CreateAsync(GatePassRequestDto dto)
    {
        if (dto.InboundAt <= dto.OutboundAt)
            throw new InvalidOperationException("Inbound time must be after outbound time.");

        var hasActive = await _db.GatePasses
            .AnyAsync(p => p.StudentId == dto.StudentId
                        && (p.Status == PassStatus.Pending || p.Status == PassStatus.Approved));

        if (hasActive)
            throw new InvalidOperationException("A pass is already pending or approved for this student. Cannot submit overlapping request.");

        var entity = new GatePass
        {
            StudentId = dto.StudentId,
            RoomNumber = dto.RoomNumber,
            Destination = dto.Destination,
            OutboundAt = dto.OutboundAt,
            InboundAt = dto.InboundAt,
            PurposeCategory = dto.PurposeCategory,
            Status = PassStatus.Pending,
            CreatedAt = DateTime.UtcNow
        };

        _db.GatePasses.Add(entity);
        await _db.SaveChangesAsync();

        return GatePassResponseDto.FromEntity(entity);
    }

    public async Task<GatePassResponseDto> ApproveAsync(int passId)
    {
        var pass = await _db.GatePasses.FindAsync(passId)
            ?? throw new KeyNotFoundException($"Gate pass {passId} not found.");

        if (pass.Status != PassStatus.Pending)
            throw new InvalidOperationException(
                $"Cannot approve a pass with status '{pass.Status}'. Only PENDING passes can be approved.");

        pass.Status = PassStatus.Approved;
        pass.ApprovedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return GatePassResponseDto.FromEntity(pass);
    }

    public async Task<GatePassResponseDto> RejectAsync(int passId, string reason)
    {
        if (string.IsNullOrWhiteSpace(reason))
            throw new InvalidOperationException("Rejection reason is mandatory.");

        var pass = await _db.GatePasses.FindAsync(passId)
            ?? throw new KeyNotFoundException($"Gate pass {passId} not found.");

        if (pass.Status != PassStatus.Pending)
            throw new InvalidOperationException(
                $"Cannot reject a pass with status '{pass.Status}'. Only PENDING passes can be rejected.");

        pass.Status = PassStatus.Rejected;
        pass.RejectedAt = DateTime.UtcNow;
        pass.RejectionReason = reason;

        await _db.SaveChangesAsync();

        return GatePassResponseDto.FromEntity(pass);
    }

    public async Task<GatePassResponseDto?> GetActivePassAsync(string studentId)
    {
        var pass = await _db.GatePasses
            .Where(p => p.StudentId == studentId
                     && (p.Status == PassStatus.Pending || p.Status == PassStatus.Approved))
            .OrderByDescending(p => p.CreatedAt)
            .FirstOrDefaultAsync();

        return pass is null ? null : GatePassResponseDto.FromEntity(pass);
    }

    public async Task<List<GatePassResponseDto>> GetGuardViewAsync()
    {
        var passes = await _db.GatePasses
            .Where(p => p.Status == PassStatus.Approved)
            .OrderBy(p => p.OutboundAt)
            .ToListAsync();

        return passes.Select(GatePassResponseDto.FromEntity).ToList();
    }

    public async Task<int> ResetDatabaseAsync()
    {
        // Deletes all passes and reseeds the identity counter
        var count = await _db.GatePasses.CountAsync();
        _db.GatePasses.RemoveRange(_db.GatePasses);
        await _db.SaveChangesAsync();

        // Reseed identity column
        await _db.Database.ExecuteSqlRawAsync("DBCC CHECKIDENT ('GatePasses', RESEED, 0);");

        return count;
    }
}
