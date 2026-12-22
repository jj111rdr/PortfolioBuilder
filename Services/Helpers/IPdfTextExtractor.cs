namespace Portfolio_Builder.Services.Helpers;

public interface IPdfTextExtractor
{
    // Extracts plain text from a PDF stream (e.g. an uploaded CV).
    // Returns the combined text of all pages.
    string ExtractText(Stream pdfStream);
}
