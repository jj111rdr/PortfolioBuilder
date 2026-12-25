using System;
using System.Collections.Generic;

namespace Portfolio_Builder.Entities.Models;

public partial class Portfolio
{
    public Guid Id { get; set; }

    public string Username { get; set; } = null!;

    public string FullName { get; set; } = null!;

    public string PortfolioLink { get; set; } = null!;

    public DateTime CreatedAt { get; set; }

    public string? Headline { get; set; }

    public string? Content { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public virtual User UsernameNavigation { get; set; } = null!;
}
