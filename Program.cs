using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;
using Portfolio_Builder.Entities.Data;
using Portfolio_Builder.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Portfolio_Builder.Services.Helpers;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.Extensions.FileProviders;
using Microsoft.AspNetCore.HttpOverrides;

var builder = WebApplication.CreateBuilder(args);

var jwtKey = builder.Configuration["AppSettings:Token"];
if (string.IsNullOrWhiteSpace(jwtKey) || jwtKey.Length < 32)
{
    throw new InvalidOperationException(
        "AppSettings:Token is missing or too short. Set it in appsettings.Development.json (dev) " +
        "or the AppSettings__Token environment variable (production).");
}
// The Groq key comes from appsettings.Development.json (gitignored), which the
// framework loads automatically in the Development environment.

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddScoped<IAuthenticationService, AuthenticationService>();
builder.Services.AddScoped<IPortfolioService, PortfolioService>();
builder.Services.AddSingleton<IPdfTextExtractor, PdfTextExtractor>(); // stateless
builder.Services.AddSingleton<ICvParsingService, CvParsingService>(); // holds a reusable ChatClient
builder.Services.AddSingleton<IHandleImagesService, HandleImageService>();
builder.Services.AddScoped<IAdminUserService, AdminUserService>();
builder.Services.AddSingleton<IEmailSender, EmailSender>(); // stateless SMTP sender
builder.Services.AddHttpClient();


builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["AppSettings:Issuer"],
            ValidAudience = builder.Configuration["AppSettings:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(builder.Configuration["AppSettings:Token"]!))
        };
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                if (context.Request.Cookies.TryGetValue("access_token", out var token))
                {
                    context.Token = token;
                }
                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-XSRF-TOKEN";   
    options.Cookie.Name = "Antiforgery";
    options.Cookie.HttpOnly = true;       
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
});

// ---- Behind a reverse proxy (Caddy) ----
// In production Caddy talks HTTPS to visitors, then forwards each request to this app over plain
// HTTP on the same machine, adding X-Forwarded-Proto: https and X-Forwarded-For: <visitor IP>.
// Trusting those headers makes Request.IsHttps true again (antiforgery REFUSES non-HTTPS requests
// because its cookie is Secure) and makes RemoteIpAddress the real visitor (needed for rate
// limiting later). By default only a proxy on THIS machine (loopback) is trusted, so nobody on the
// internet can fake "I came over HTTPS" by sending the header themselves.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
});

var app = builder.Build();

// Must run FIRST, so everything after it sees the visitor's real scheme and IP.
app.UseForwardedHeaders();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}
app.UseStaticFiles();

// ---- Serve user-uploaded pictures at /ImageUploads/... from wherever they live on disk ----
// Production keeps them OUTSIDE the app folder (ImageUploadPath:RootPath), so a redeploy can't
// delete them; UseStaticFiles above only sees wwwroot, so this second mapping serves that folder.
var uploadsRoot = HandleImageService.ResolveUploadsRoot(app.Configuration, app.Environment);
Directory.CreateDirectory(uploadsRoot); // PhysicalFileProvider refuses a folder that doesn't exist
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(uploadsRoot),
    RequestPath = "/" + HandleImageService.UrlPrefix(app.Configuration),
    OnPrepareResponse = ctx =>
    {
        var headers = ctx.Context.Response.Headers;
        // Never let a browser "guess" a different type for a user file (e.g. run it as HTML/script).
        headers["X-Content-Type-Options"] = "nosniff";
        // Each upload gets a brand-new GUID file name and is never modified, so browsers may
        // cache it for a year. Saves bandwidth on the small server.
        headers.CacheControl = "public, max-age=31536000, immutable";
    }
});

app.UseHttpsRedirection();


// ORDER MATTERS: authentication (who are you?) must run BEFORE
// authorization (are you allowed?). Reversing them makes every
// [Authorize] endpoint return 401 even with a valid token.
app.UseAuthentication();
app.UseAuthorization();

// Skips safe GET requests and the endpoints that run before the SPA has a CSRF token (login, create-user, refresh-token, etc.).
app.Use(async (context, next) =>
{
    var method = context.Request.Method;
    var path = context.Request.Path.Value ?? "";

    var isMutating = HttpMethods.IsPost(method) || HttpMethods.IsPut(method)
                  || HttpMethods.IsDelete(method) || HttpMethods.IsPatch(method);

    // Endpoints that run BEFORE the SPA has a CSRF token (no cookie session yet).
    var isBootstrap = path.StartsWith("/api/Authentication/login", StringComparison.OrdinalIgnoreCase)
                   || path.StartsWith("/api/Authentication/create-user", StringComparison.OrdinalIgnoreCase)
                   || path.StartsWith("/api/Authentication/refresh-token", StringComparison.OrdinalIgnoreCase)
                   || path.StartsWith("/api/Authentication/forgot-password", StringComparison.OrdinalIgnoreCase)
                   || path.StartsWith("/api/Authentication/reset-password", StringComparison.OrdinalIgnoreCase)
                   || path.StartsWith("/api/Authentication/confirm-email", StringComparison.OrdinalIgnoreCase)
                   || path.StartsWith("/api/Authentication/resend-confirmation", StringComparison.OrdinalIgnoreCase)
                   || path.StartsWith("/api/Authentication/logout", StringComparison.OrdinalIgnoreCase)
                   || path.StartsWith("/api/Authentication/CSRF", StringComparison.OrdinalIgnoreCase);

    if (isMutating && !isBootstrap)
    {
        var antiforgery = context.RequestServices
            .GetRequiredService<IAntiforgery>();
        try
        {
            await antiforgery.ValidateRequestAsync(context);
        }
        catch (AntiforgeryValidationException)
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            await context.Response.WriteAsync("CSRF validation failed.");
            return;
        }
    }
    await next();
});

app.MapControllers();

// ---- Serve the React SPA (production: the published wwwroot holds the built React app) ----
// An unknown /api/... URL must stay a real 404. Without this line the SPA fallback below
// would answer it with index.html (HTTP 200), and API bugs would look like "HTML instead of JSON".
app.Map("/api/{**rest}", () => Results.NotFound());

// Any other URL that isn't a file (/, /build, /PortfolioBuilder/ali, ...) gets index.html, and
// React Router picks the page in the browser. "no-cache" makes browsers re-check index.html on
// every visit, so after a redeploy nobody keeps an old copy pointing at deleted JS files.
// (The hashed JS/CSS files under /assets can be cached; their names change on every build.)
app.MapFallbackToFile("index.html", new StaticFileOptions
{
    OnPrepareResponse = ctx => ctx.Context.Response.Headers.CacheControl = "no-cache"
});

app.Run();
