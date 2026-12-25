using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace Portfolio_Builder.Services;

// Sends email over SMTP using MailKit (Microsoft's recommended library;
// the old System.Net.Mail.SmtpClient is obsolete). Credentials come from config:
// non-secret host/port/from in appsettings.json, SmtpUser/SmtpPassword in the
// gitignored appsettings.Development.json.
public class EmailSender(IConfiguration configuration) : IEmailSender
{
    public async Task SendAsync(string toAddress, string subject, string htmlBody)
    {
        var message = new MimeMessage();
        message.From.Add(new MailboxAddress(
            configuration["Email:FromName"],
            configuration["Email:FromAddress"]));
        message.To.Add(MailboxAddress.Parse(toAddress));
        message.Subject = subject;
        message.Body = new BodyBuilder { HtmlBody = htmlBody }.ToMessageBody();

        using var client = new SmtpClient();

        // Gmail uses STARTTLS on port 587: connect in the clear, then upgrade to TLS.
        await client.ConnectAsync(
            configuration["Email:SmtpHost"],
            configuration.GetValue<int>("Email:SmtpPort"),
            SecureSocketOptions.StartTls);

        // The "password" is the Gmail App Password, not the account password.
        await client.AuthenticateAsync(
            configuration["Email:SmtpUser"],
            configuration["Email:SmtpPassword"]);

        await client.SendAsync(message);
        await client.DisconnectAsync(true);
    }
}
