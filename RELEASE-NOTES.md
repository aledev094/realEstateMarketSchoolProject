# LandVista - defense release

Local educational demo only. Demo Pay uses simulated money. Map pins and listing illustrations in the demo seed are illustrative, not verified cadastral information.

## Start
From project root in Windows PowerShell, with Docker Desktop running:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\Start-LandVistaV2.ps1 -ProjectRoot (Get-Location).Path -AskGeminiKey
```

Use a private LAN. Open FE/index.html with VS Code Live Server on port 5500. Never commit actual keys, .env, runtime uploads or database exports. See README.md for project configuration. A new Docker volume initializes from the clean seed in init_dbs.sql; existing volumes are not overwritten.

## Test

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\Test-LandVistaBuild.ps1 -ProjectRoot (Get-Location).Path -UnitTests
powershell -NoProfile -ExecutionPolicy Bypass -File .\Test-LandVistaRegression.ps1
```

Regression checks are for the exercised QA database before the final reset, not the pristine release seed: they assume the demo accounts exist, verification verif-02 was approved and payment notices exist. They create and cancel/reject demo appointments, not delete data. Use only on the local demo database. The build check and selected API tests do not prove absence of all defects. External Google OAuth callback, real payments, external provider outages, race conditions, and full browser/CRUD coverage are not guaranteed by these tests.

## Reset (optional, destructive to local seeded demo records)

`Reset-LandVistaDemo.ps1` without `-ResetDemo` performs preflight only. `-ResetDemo` replaces seeded data, so do not run against production or during a demo. It backs up local schemas and checks known account IDs. See demo/README.md. Do not use this reset just to run regression.

## Clean release baseline
24 available illustrative listings, 72 images, 14 demo accounts, 5 verified seed sellers. All wallets zero, all profiles FREE, no memberships, transactions, demands, proposals, pending KYC or user interactions. See demo/README.md. Five approved synthetic KYC fixtures are retained for listing ownership. Run regression before reset; verify the clean state with `.\Reset-LandVistaDemo.ps1 -VerifyClean`. Do not run mutating tests after the final reset without resetting again.
