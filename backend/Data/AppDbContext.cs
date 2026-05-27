using Microsoft.EntityFrameworkCore;
using GatePassApi.Models;

namespace GatePassApi.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<GatePass> GatePasses => Set<GatePass>();
    public DbSet<ErrorLog> ErrorLogs => Set<ErrorLog>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<Warden> Wardens => Set<Warden>();
    public DbSet<Student> Students => Set<Student>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<GatePass>(entity =>
        {
            entity.HasIndex(e => e.StudentId)
                  .HasDatabaseName("IX_GatePasses_ActivePass")
                  .IsUnique()
                  .HasFilter("[Status] IN ('PENDING', 'APPROVED')");

            entity.HasIndex(e => new { e.Status, e.OutboundAt })
                  .HasDatabaseName("IX_GatePasses_Status_Outbound")
                  .IncludeProperties(e => new { e.StudentId, e.RoomNumber, e.Destination, e.PurposeCategory, e.CreatedAt });

            entity.HasIndex(e => new { e.StudentId, e.CreatedAt })
                  .HasDatabaseName("IX_GatePasses_StudentId")
                  .IsDescending(false, true);
        });
    }
}
