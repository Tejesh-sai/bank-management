# BankDesk — ASP.NET Core + SQLite

This standalone branch management demo uses ASP.NET Core 10 minimal APIs, Microsoft.Data.Sqlite and a locally bundled React dashboard. No Next.js, PostgreSQL, Node.js, or external database server is required to run it.

## Run locally

1. Install the .NET 10 SDK from https://dotnet.microsoft.com/download/dotnet/10 .
2. Extract the archive. Open a terminal in outputs/BankManagement (containing BankManagement.csproj).
3. Run `dotnet run --urls http://localhost:5050` (first run needs NuGet access).
4. Visit http://localhost:5050 . Stop with Ctrl+C. Alternatively open BankDesk.csproj in Visual Studio with .NET 10 support and use the address in the output window.

On first launch the app creates `App_Data/bank.db` with fictional customers, accounts and transactions. To start with no records run `dotnet run --urls http://localhost:5050 --SeedDemo=false`. Keep this option on if the database is empty. To reset, stop the app, back up App_Data, then move it out of the project before restarting. Existing PostgreSQL data is not imported. Never put a database inside wwwroot.

## Project structure

- Program.cs: HTTP endpoints for dashboard reads, customer creation, account opening and transactions.
- Bank.cs: SQLite schema, sample data and transactional ledger updates. Money is stored in integer paise. Timestamps use UTC epoch milliseconds.
- wwwroot: HTML, CSS, font, bank illustration and prebuilt browser script.
- Client/dashboard.tsx: editable frontend source, including reports and CSV export.

To edit CSS directly, change wwwroot/dashboard.css. Only if editing dashboard.tsx, install Node.js and run these commands from BankDesk:

    cd Client
    npm install --no-save --no-package-lock react@19.2.6 react-dom@19.2.6 lucide-react@1.94.0 recharts@3.11.3 esbuild@0.25.12
    npx esbuild dashboard.tsx --bundle --minify --jsx=automatic --outfile=../wwwroot/dashboard.js

For a local release build run `dotnet publish -c Release`. Keep the working directory writable for App_Data.

## Scope

This is a single-branch demonstration for local use with fictional data, not a production banking system. There is no authentication or access control. Do not expose it publicly or use real customer information. A production implementation needs identity, authorization, audit and reconciliation controls, encryption, backups and independent security review.

