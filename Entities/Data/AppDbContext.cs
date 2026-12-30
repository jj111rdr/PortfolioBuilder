using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using Portfolio_Builder.Entities.Models;

namespace Portfolio_Builder.Entities.Data;

public partial class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Portfolio> Portfolios { get; set; }

    public virtual DbSet<User> Users { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Portfolio>(entity =>
        {
            entity.HasIndex(e => e.PortfolioLink, "IX_Portfolios_PortfolioLink").IsUnique();

            entity.HasIndex(e => e.Username, "IX_Portfolios_Username").IsUnique();

            entity.Property(e => e.Id)
                .ValueGeneratedNever()
                .HasColumnType("GUID");
            entity.Property(e => e.CreatedAt).HasColumnType("DATETIME");
            entity.Property(e => e.UpdatedAt).HasColumnType("DATETIME");
            entity.Property(e => e.Username).UseCollation("NOCASE");

            entity.HasOne(d => d.UsernameNavigation).WithOne(p => p.Portfolio)
                .HasPrincipalKey<User>(p => p.Username)
                .HasForeignKey<Portfolio>(d => d.Username);
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(e => e.Email, "IX_Users_Email").IsUnique();

            entity.HasIndex(e => e.Username, "IX_Users_Username").IsUnique();

            entity.Property(e => e.Id)
                .ValueGeneratedNever()
                .HasColumnType("GUID");
            entity.Property(e => e.CreatedAt).HasColumnType("DATETIME");
            entity.Property(e => e.DateOfBirth).HasColumnType("DATEONLY");
            entity.Property(e => e.Email).UseCollation("NOCASE");
            entity.Property(e => e.EmailConfirmationTokenExpiry).HasColumnType("DATETIME");
            entity.Property(e => e.EmailConfirmed).HasColumnType("BOOLEAN");
            entity.Property(e => e.PasswordResetTokenExpiry).HasColumnType("DATETIME");
            entity.Property(e => e.RefreshTokenExpireTime).HasColumnType("DATETIME");
            entity.Property(e => e.Role).HasDefaultValue("user");
            entity.Property(e => e.Username).UseCollation("NOCASE");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
