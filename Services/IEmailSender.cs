namespace Portfolio_Builder.Services;

// Abstracts "send an email" so the rest of the app never touches SMTP directly.
// Swap EmailSender for a SendGrid/Brevo version later = one line in Program.cs.
public interface IEmailSender
{
    Task SendAsync(string toAddress, string subject, string htmlBody);
}
