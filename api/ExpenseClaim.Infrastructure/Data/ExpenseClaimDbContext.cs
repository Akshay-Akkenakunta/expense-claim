using ExpenseClaim.Domain.Entities;
using ExpenseClaim.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace ExpenseClaim.Infrastructure.Data;

public class ExpenseClaimDbContext : DbContext
{
    public ExpenseClaimDbContext(DbContextOptions<ExpenseClaimDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Claim> Claims => Set<Claim>();
    public DbSet<ClaimLine> ClaimLines => Set<ClaimLine>();
    public DbSet<ClaimDecision> ClaimDecisions => Set<ClaimDecision>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(e =>
        {
            e.HasKey(u => u.Id);
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.Email).HasMaxLength(256).IsRequired();
            e.Property(u => u.PasswordHash).HasMaxLength(512).IsRequired();
            e.Property(u => u.Role).HasConversion<string>().HasMaxLength(20);
            e.Property(u => u.DisplayName).HasMaxLength(256).IsRequired();
        });

        modelBuilder.Entity<Claim>(e =>
        {
            e.HasKey(c => c.Id);
            e.Property(c => c.Title).HasMaxLength(256).IsRequired();
            e.Property(c => c.Currency).HasMaxLength(3).IsRequired();
            e.Property(c => c.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(c => c.Total).HasColumnType("decimal(18,2)");
            e.HasOne(c => c.Owner).WithMany(u => u.Claims).HasForeignKey(c => c.OwnerUserId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(c => new { c.Status, c.UpdatedAt }).HasDatabaseName("IX_Claims_Status_UpdatedAt");
            e.HasIndex(c => c.OwnerUserId).HasDatabaseName("IX_Claims_OwnerUserId");
        });

        modelBuilder.Entity<ClaimLine>(e =>
        {
            e.HasKey(l => l.Id);
            e.Property(l => l.Description).HasMaxLength(500).IsRequired();
            e.Property(l => l.Amount).HasColumnType("decimal(18,2)");
            e.Property(l => l.Note).HasMaxLength(1000);
            e.Property(l => l.Category).HasConversion<string>().HasMaxLength(20);
            e.HasOne(l => l.Claim).WithMany(c => c.Lines).HasForeignKey(l => l.ClaimId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ClaimDecision>(e =>
        {
            e.HasKey(d => d.Id);
            e.Property(d => d.Decision).HasMaxLength(20).IsRequired();
            e.Property(d => d.Comment).HasMaxLength(1000).IsRequired();
            e.HasOne(d => d.Claim).WithMany(c => c.Decisions).HasForeignKey(d => d.ClaimId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(d => d.DecidedBy).WithMany().HasForeignKey(d => d.DecidedByUserId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
