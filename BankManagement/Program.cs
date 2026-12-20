using Microsoft.Data.Sqlite;
using System.Net.Mail;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
var folder = Path.Combine(app.Environment.ContentRootPath, "App_Data");
Directory.CreateDirectory(folder);
var connectionString = new SqliteConnectionStringBuilder {
    DataSource = Path.Combine(folder, "bank.db"), ForeignKeys = true
}.ToString();
SqliteConnection Open()
{
    var db = new SqliteConnection(connectionString);
    db.Open();
    return db;
}
using (var db = Open()) Bank.Initialize(db, builder.Configuration.GetValue("SeedDemo", true));
app.UseDefaultFiles();
app.UseStaticFiles();
app.Use(async (context, next) => {
    context.Response.Headers.CacheControl = "no-store";
    await next();
});
app.MapGet("/api/dashboard", () => {
    using var db = Open();
    using var tx = db.BeginTransaction(deferred: true);
    var people = tx.Read("SELECT id,name,email,created FROM customers ORDER BY id DESC");
    var ac = tx.Read("SELECT id,owner,type,balance,created FROM accounts ORDER BY id DESC");
    var rows = tx.Read("SELECT id,account,kind,amount,created FROM entries ORDER BY created DESC,id DESC");
    tx.Commit();
    return new { people, ac, rows, now = Bank.Now };
});
app.MapPost("/api/customers", (Customer input) => {
    var name = input.Name?.Trim();
    var email = input.Email?.Trim().ToLowerInvariant();
    if (string.IsNullOrEmpty(name) || name.Length > 80 || string.IsNullOrEmpty(email) || email.Length > 254 ||
        !MailAddress.TryCreate(email, out var address) || address.Address != email || !address.Host.Contains('.'))
        return Results.BadRequest("Enter a name and valid email address.");
    using var db = Open();
    using var tx = db.BeginTransaction();
    if (tx.Execute("INSERT INTO customers(name,email,created) VALUES($a,$b,$c) ON CONFLICT(email) DO NOTHING", name, email, Bank.Now) == 0)
        return Results.Conflict("Email already in use.");
    tx.Commit();
    return Results.Ok();
});
app.MapPost("/api/accounts", (Account input) => {
    if (input.Type is not ("Savings" or "Current")) return Results.BadRequest("Invalid account type.");
    using var db = Open();
    using var tx = db.BeginTransaction();
    if (tx.Execute("INSERT INTO accounts(owner,type,created) SELECT id,$b,$c FROM customers WHERE id=$a", input.Id, input.Type, Bank.Now) == 0)
        return Results.BadRequest("Customer not found.");
    tx.Commit();
    return Results.Ok();
});
app.MapPost("/api/transactions", (Movement input) => {
    if (input.Type is not ("Deposit" or "Withdrawal") || input.Amount is <= 0 or > 1000000000 || decimal.Round(input.Amount,2) != input.Amount)
        return Results.BadRequest("Select a transaction type and enter a positive amount with up to two decimal places (maximum ₹1 billion).");
    using var db = Open();
    using var tx = db.BeginTransaction();
    if (!tx.Post(input.Id, input.Type, (long)(input.Amount * 100), Bank.Now))
        return Results.BadRequest("Insufficient balance or invalid account.");
    tx.Commit();
    return Results.Ok();
});
app.Run();
record Customer(string? Name, string? Email);
record Account(int Id, string? Type);
record Movement(int Id, string? Type, decimal Amount);

