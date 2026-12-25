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

            var uploadsFolderPath = configuration["ImageUploadPath:BaseUrl"] ?? "ImageUploads";
            var uploadsFolder = Path.Combine(environment.WebRootPath, uploadsFolderPath, username);
            Directory.CreateDirectory(uploadsFolder);

            var fileName = $"{Guid.NewGuid()}{extension}";
            var filePath = Path.Combine(uploadsFolder, fileName);
            await using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            var fullFilePath = $"/{uploadsFolderPath}/{username}/{fileName}".Replace("\\", "/");
            return fullFilePath;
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
            var uploadsFolderPath = configuration["ImageUploadPath:BaseUrl"] ?? "ImageUploads";
            var imageLocation = Path.Combine(environment.WebRootPath, uploadsFolderPath, username, imageFileName);
            if (File.Exists(imageLocation))
            {
                File.Delete(imageLocation);
            }
            return Task.CompletedTask;
        }
    }
}
