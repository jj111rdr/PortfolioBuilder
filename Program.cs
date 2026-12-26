using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;
using Portfolio_Builder.Entities.Data;
using Portfolio_Builder.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Portfolio_Builder.Services.Helpers;

var builder = WebApplication.CreateBuilder(args);

// The Groq key comes from appsettings.Development.json (gitignored), which the
// framework loads automatically in the Development environment.

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddScoped<IAuthenticationService, AuthenticationService>();
builder.Services.AddScoped<IPortfolioService, PortfolioService>();
builder.Services.AddSingleton<IPdfTextExtractor, PdfTextExtractor>(); // stateless
builder.Services.AddSingleton<ICvParsingService, CvParsingService>(); // holds a reusable ChatClient
builder.Services.AddSingleton<IHandleImagesService, HandleImageService>();
builder.Services.AddScoped<IAdminUserService, AdminUserService>();
builder.Services.AddSingleton<IEmailSender, EmailSender>(); // stateless SMTP sender
builder.Services.AddHttpClient();

// CORS — browsers block cross-origin calls by default, so the React dev server
// (a different origin: http://localhost:5173) can't call this API (https://localhost:7036)
// until we explicitly allow it.
const string DevCorsPolicy = "DevCors";
builder.Services.AddCors(options =>
{
    options.AddPolicy(DevCorsPolicy, policy =>
        policy.WithOrigins("http://localhost:5173") // Vite dev server
              .AllowAnyHeader()
              .AllowAnyMethod());
});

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

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}
app.UseStaticFiles();
app.UseHttpsRedirection();

// CORS must run before authentication/authorization so preflight (OPTIONS)
// requests are answered and the allow-origin header is added to responses.
app.UseCors(DevCorsPolicy);

// ORDER MATTERS: authentication (who are you?) must run BEFORE
// authorization (are you allowed?). Reversing them makes every
// [Authorize] endpoint return 401 even with a valid token.
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
