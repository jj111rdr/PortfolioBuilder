using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using Portfolio_Builder.Entities.Models;

namespace Portfolio_Builder.Entities.Data;

public partial class AppDbContext : DbContext
{
    public AppDbContext()
    {
    }

    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Portfolio> Portfolios { get; set; }

    public virtual DbSet<User> Users { get; set; }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
#warning To protect potentially sensitive information in your connection string, you should move it out of source code. You can avoid scaffolding the connection string by using the Name= syntax to read it from configuration - see https://go.microsoft.com/fwlink/?linkid=2131148. For more guidance on storing connection strings, see https://go.microsoft.com/fwlink/?LinkId=723263.
        => optionsBuilder.UseSqlServer("Server=localhost;Initial Catalog=Portfolio_Builder;Integrated Security=True;Encrypt=True;Trust Server Certificate=True");

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Portfolio>(entity =>
        {
            entity.HasIndex(e => e.PortfolioLink, "UQ_Portfolios_PortfolioLink").IsUnique();

            entity.HasIndex(e => e.Username, "UQ_Portfolios_Username").IsUnique();

            entity.Property(e => e.Id).HasDefaultValueSql("(newsequentialid())", "DF_Portfolios_Id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(3)
                .HasDefaultValueSql("(sysutcdatetime())", "DF_Portfolios_CreatedAt");
            entity.Property(e => e.FullName).HasMaxLength(201);
            entity.Property(e => e.Headline).HasMaxLength(200);
            entity.Property(e => e.PortfolioLink).HasMaxLength(256);
            entity.Property(e => e.UpdatedAt).HasPrecision(3);
            entity.Property(e => e.Username).HasMaxLength(39);

            entity.HasOne(d => d.UsernameNavigation).WithOne(p => p.Portfolio)
                .HasPrincipalKey<User>(p => p.Username)
                .HasForeignKey<Portfolio>(d => d.Username);
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(e => e.Email, "UQ_Users_Email").IsUnique();

            entity.HasIndex(e => e.Username, "UQ_Users_Username").IsUnique();

            entity.Property(e => e.Id).HasDefaultValueSql("(newsequentialid())", "DF_Users_Id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(3)
                .HasDefaultValueSql("(sysutcdatetime())", "DF_Users_CreatedAt");
            entity.Property(e => e.Email).HasMaxLength(256);
            entity.Property(e => e.EmailConfirmationTokenHash).HasMaxLength(256);
            entity.Property(e => e.FirstName).HasMaxLength(100);
            entity.Property(e => e.Gender).HasMaxLength(20);
            entity.Property(e => e.LastName).HasMaxLength(100);
            entity.Property(e => e.PasswordResetTokenHash).HasMaxLength(256);
            entity.Property(e => e.RefreshTokenExpireTime).HasPrecision(3);
            entity.Property(e => e.Role)
                .HasMaxLength(20)
                .HasDefaultValue("user", "DF_Users_Role");
            entity.Property(e => e.Username).HasMaxLength(39);
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
