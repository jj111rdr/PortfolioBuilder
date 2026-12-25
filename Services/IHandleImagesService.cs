namespace Portfolio_Builder.Services
{
    public interface IHandleImagesService
    {
        Task<string> UploadImageAsync(IFormFile file, string username);
        Task DeleteImageAsync(string imageUrl, string username);
    }
}
