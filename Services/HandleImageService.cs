namespace Portfolio_Builder.Services
{
    public class HandleImageService(IWebHostEnvironment environment, IConfiguration configuration) : IHandleImagesService
    {
        private readonly Dictionary<string, string> _allowedExtensions = new()
        {
            { ".jpg", "image/jpeg" },
            { ".jpeg", "image/jpeg" },
            { ".png", "image/png" },
            {".webp", "image/webp" }
        };
        private const long MaxFileSize = 3 * 1024 * 1024; // 3 MB

        // URL prefix the pictures are served under, e.g. "/ImageUploads/ali/x.png".
        // Stays the same in every environment, so stored portfolio JSON never needs rewriting.
        public static string UrlPrefix(IConfiguration configuration)
            => configuration["ImageUploadPath:BaseUrl"] ?? "ImageUploads";

        // WHERE ON DISK the pictures live. One place decides it, used by this service AND by
        // Program.cs (which serves the folder), so the two can never disagree.
        //  - ImageUploadPath:RootPath set (production): an absolute folder OUTSIDE the app, e.g.
        //    /var/lib/portfoliobuilder/uploads, so redeploying the app never deletes user pictures.
        //  - not set (development): wwwroot/ImageUploads, exactly as before.
        public static string ResolveUploadsRoot(IConfiguration configuration, IWebHostEnvironment environment)
        {
            var configured = configuration["ImageUploadPath:RootPath"];
            return string.IsNullOrWhiteSpace(configured)
                ? Path.Combine(environment.WebRootPath, UrlPrefix(configuration))
                : configured;
        }

        public async Task<string> UploadImageAsync(IFormFile file, string username)
        {
            if(file == null || file.Length == 0)
            {
                throw new ArgumentException("File is empty or null.");
            }
            if(file.Length > MaxFileSize)
            {
                throw new ArgumentException("File size exceeds the maximum allowed size.\nMax size allowed is 3 MB.");
            }
            var extension = Path.GetExtension(file.FileName).ToLower();
            if (!_allowedExtensions.TryGetValue(extension, out var expectedContentType)
                || file.ContentType != expectedContentType)
            {
                throw new ArgumentException("Invalid file type. Only JPG, JPEG, PNG, and WEBP are allowed.");
            }

            var uploadsFolder = Path.Combine(ResolveUploadsRoot(configuration, environment), username);
            Directory.CreateDirectory(uploadsFolder);

            var fileName = $"{Guid.NewGuid()}{extension}";
            var filePath = Path.Combine(uploadsFolder, fileName);
            await using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            return $"/{UrlPrefix(configuration)}/{username}/{fileName}";
        }

        public Task DeleteImageAsync(string imageUrl, string username)
        {
            if(string.IsNullOrEmpty(imageUrl))
            {
                throw new ArgumentException("Image URL is null or empty.");
            }
            var imageFileName = Path.GetFileName(imageUrl);
            if(string.IsNullOrEmpty(imageFileName) || imageFileName.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0)
            {
                throw new ArgumentException("Invalid image reference.");
            }
            var imageLocation = Path.Combine(ResolveUploadsRoot(configuration, environment), username, imageFileName);
            if (File.Exists(imageLocation))
            {
                File.Delete(imageLocation);
            }
            return Task.CompletedTask;
        }
    }
}
