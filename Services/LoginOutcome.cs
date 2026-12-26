namespace Portfolio_Builder.Services;

// Why login did/didn't succeed — lets the controller return the right status code
// and message without matching on error strings.
public enum LoginOutcome
{
    Success,
    InvalidCredentials,
    EmailNotConfirmed
}
