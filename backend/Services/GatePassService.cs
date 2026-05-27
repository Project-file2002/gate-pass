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
        // Guard verification: pass is valid if APPROVED, not yet checked-in (completed),
        // and within return window
        var pass = await _db.GatePasses
            .Where(p => p.StudentId == studentId
                     && p.Status == PassStatus.Approved
                     && p.CheckedInAt == null
                     && p.InboundAt >= DateTime.UtcNow)
            .OrderByDescending(p => p.ApprovedAt)
            .FirstOrDefaultAsync();

        return pass is null ? null : GatePassResponseDto.FromEntity(pass);
    }

    public async Task<GatePassResponseDto> CreateAsync(GatePassRequestDto dto)
    {
        if (dto.InboundAt <= dto.OutboundAt)
            throw new InvalidOperationException("Inbound time must be after outbound time.");

        // An "active" pass is one that hasn't been checked back in yet
        var hasActive = await _db.GatePasses
            .AnyAsync(p => p.StudentId == dto.StudentId
                        && (p.Status == PassStatus.Pending
                            || (p.Status == PassStatus.Approved && p.CheckedInAt == null)));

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
                     && (p.Status == PassStatus.Pending
                         || (p.Status == PassStatus.Approved && p.CheckedInAt == null)))
            .OrderByDescending(p => p.CreatedAt)
            .FirstOrDefaultAsync();

        return pass is null ? null : GatePassResponseDto.FromEntity(pass);
    }

    public async Task<List<GatePassResponseDto>> GetGuardViewAsync()
    {
        // Show only passes that the guard still needs to act on:
        // approved AND not yet checked back in. Once a student returns, the
        // card disappears from the security portal.
        var passes = await _db.GatePasses
            .Where(p => p.Status == PassStatus.Approved && p.CheckedInAt == null)
            .OrderBy(p => p.OutboundAt)
            .ToListAsync();

        return passes.Select(GatePassResponseDto.FromEntity).ToList();
    }

    public async Task<GatePassResponseDto> CheckOutAsync(int passId)
    {
        var pass = await _db.GatePasses.FindAsync(passId)
            ?? throw new KeyNotFoundException($"Gate pass {passId} not found.");

        if (pass.Status != PassStatus.Approved)
            throw new InvalidOperationException(
                $"Only APPROVED passes can be checked out. Current status: {pass.Status}.");

        if (pass.CheckedOutAt != null)
            throw new InvalidOperationException("Student has already been checked out for this pass.");

        if (pass.CheckedInAt != null)
            throw new InvalidOperationException("This pass is already completed.");

        pass.CheckedOutAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return GatePassResponseDto.FromEntity(pass);
    }

    public async Task<GatePassResponseDto> CheckInAsync(int passId)
    {
        var pass = await _db.GatePasses.FindAsync(passId)
            ?? throw new KeyNotFoundException($"Gate pass {passId} not found.");

        if (pass.Status != PassStatus.Approved)
            throw new InvalidOperationException(
                $"Only APPROVED passes can be checked in. Current status: {pass.Status}.");

        if (pass.CheckedOutAt == null)
            throw new InvalidOperationException("Cannot check in: student was never checked out.");

        if (pass.CheckedInAt != null)
            throw new InvalidOperationException("Student has already been checked in for this pass.");

        pass.CheckedInAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return GatePassResponseDto.FromEntity(pass);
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

    public async Task<int> SeedMockDataAsync(int count = 10)
    {
        var rng = new Random();
        var destinations = new[]
        {
            "City Mall", "Family Home", "Apollo Hospital", "Friend's Apartment",
            "INOX Cinema", "Central Library", "Market Yard", "Spice Restaurant",
            "HDFC Bank", "College Trip - Goa", "Railway Station", "Airport",
            "Gym - Cult.fit", "Coffee Cafe", "Sports Complex"
        };
        var purposes = new[]
        {
            "Weekend Home Visit",
            "Local Shopping",
            "Medical Emergency",
            "Other"
        };
        var rooms = new[]
        {
            "A-101", "A-202", "A-305", "B-104", "B-211", "B-308",
            "C-102", "C-206", "C-310", "D-115", "D-220", "D-301"
        };
        var firstSeeds = new[]
        {
            "Aarav", "Vihaan", "Aditya", "Krishna", "Rohan",
            "Ishaan", "Arjun", "Karthik", "Pranav", "Yash",
            "Riya", "Ananya", "Diya", "Kavya", "Saanvi"
        };

        // Skip students that already have an active pass to satisfy the unique filtered index
        var blocked = await _db.GatePasses
            .Where(p => p.Status == PassStatus.Pending
                     || (p.Status == PassStatus.Approved && p.CheckedInAt == null))
            .Select(p => p.StudentId)
            .ToListAsync();
        var blockedSet = new HashSet<string>(blocked, StringComparer.OrdinalIgnoreCase);

        var now = DateTime.UtcNow;
        var added = 0;
        var suffix = 101;

        while (added < count && suffix < 999)
        {
            var studentId = $"STU{suffix:000}";
            suffix++;

            if (blockedSet.Contains(studentId)) continue;

            var outbound = now.AddHours(rng.Next(2, 48)).AddMinutes(rng.Next(0, 60));
            var inbound = outbound.AddHours(rng.Next(2, 24));

            _db.GatePasses.Add(new GatePass
            {
                StudentId = studentId,
                RoomNumber = rooms[rng.Next(rooms.Length)],
                Destination =
                    $"{destinations[rng.Next(destinations.Length)]} ({firstSeeds[rng.Next(firstSeeds.Length)]})",
                OutboundAt = outbound,
                InboundAt = inbound,
                PurposeCategory = purposes[rng.Next(purposes.Length)],
                Status = PassStatus.Pending,
                CreatedAt = now.AddMinutes(-rng.Next(1, 90))
            });

            blockedSet.Add(studentId);
            added++;
        }

        if (added > 0)
            await _db.SaveChangesAsync();

        return added;
    }
}
