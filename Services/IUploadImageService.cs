namespace Portfolio_Builder.Services
{
    public interface IUploadImageService
    {
        Task<string> UploadImageAsync(IFormFile file, string username);
    }
}
