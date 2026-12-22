using System.Text;
using UglyToad.PdfPig;                 // namespace is UglyToad.PdfPig (package id: PdfPig)
using UglyToad.PdfPig.Content;

namespace Portfolio_Builder.Services.Helpers;

// Extracts text from a PDF using PdfPig (pure-managed, no native deps).
// Stateless -> safe to register as a singleton.
public class PdfTextExtractor : IPdfTextExtractor
{
    public string ExtractText(Stream pdfStream)
    {
        var sb = new StringBuilder();

        // Clickable links in the PDF. The VISIBLE text of a link is often shortened
        // ("linkedin.com/in/Name") and can even differ from where it really points,
        // so we also collect the real targets and hand them to the LLM.
        var hyperlinks = new List<string>();

        // PdfDocument.Open reads the whole stream; it does not keep it open.
        using var document = PdfDocument.Open(pdfStream);

        foreach (Page page in document.GetPages())
        {
            // page.Text is the raw extracted text for the page. We add a blank
            // line between pages so the LLM sees clear page boundaries.
            sb.AppendLine(page.Text);
            sb.AppendLine();

            foreach (var link in page.GetHyperlinks())
            {
                var uri = link.Uri?.Trim();
                if (!string.IsNullOrEmpty(uri) && !hyperlinks.Contains(uri))
                {
                    hyperlinks.Add(uri);
                }
            }
        }

        if (hyperlinks.Count > 0)
        {
            sb.AppendLine("HYPERLINKS IN THE PDF (actual link targets):");
            foreach (var uri in hyperlinks)
            {
                sb.AppendLine($"- {uri}");
            }
        }

        return sb.ToString().Trim();
    }
}
