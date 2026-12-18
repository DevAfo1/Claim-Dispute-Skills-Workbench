# Claim Dispute Skills Workbench

A modular, deterministic toolkit and web workbench for assisting patients and advocates with **insurance claim disputes** — built with React, TypeScript, Vite, Tailwind CSS, and Firebase (Firestore + Google Sign-In).

> **Disclaimer:** This project provides informational templates and deadline references only — not legal or medical advice. Always verify appeal deadlines, policy terms, and submission addresses with your insurer and state Department of Insurance.

## Project Overview

| Area | What it provides |
| --- | --- |
| **Dispute Pipeline** | Deterministic 5-step flow: parse EOB text (`eob-reader`), classify CARC/RARC denial codes (`denial-classifier`), compute filing deadlines (`deadline-tracker`), draft an editable Markdown appeal letter (`appeal-letter-generator`), and emit a `CLAIM SUMMARY` block. |
| **50-State Deadlines** | Searchable, sortable `deadline-rules.json` covering all 50 US states + DC, with regulator names, internal/external review windows, verification status, and `last_verified` timestamps. |
| **Test Harness** | Zero-LLM regression suite running in both the browser UI and Node.js (`node:test`) against anonymized EOB fixtures (`CO-197`, `CO-50`, `CO-29`, `PR-204`, `CO-16`). |
| **Saved Disputes** | Optional Google Sign-In backed by Firebase Firestore so authenticated users can save, reload, update, archive, and delete private dispute drafts. |
| **Repository Explorer** | Browse and download all skill definitions (`SKILL.md`), JSON rule files, letter templates, prompts, and fixtures as individual files or a full JSON bundle. |

## Repository Layout

```text
├── firebase-blueprint.json     # Firestore entity schemas & collection paths
├── firestore.rules             # Hardened security rules (owner-scoped, validated)
├── security_spec.md            # Security invariants & adversarial test payloads
├── src/
│   ├── components/             # Pipeline, Saved Disputes, Deadlines, Test Harness, Repo UI
│   ├── data/                   # CARC/RARC codes, 50-state rules, templates, fixtures, repo bundle
│   ├── dispute/                # Pure deterministic skill functions, harness, and node:test suite
│   ├── lib/                    # Firebase init, validation constants, and Firestore store
│   └── utils/                  # Clipboard & file download helpers
└── index.html / package.json / vite.config.ts
```

## Quick Start

```bash
# Install dependencies
npm install

# Run the deterministic test harness
npm test

# Type-check
npm run lint

# Build for production
npm run build
```

## Firebase Configuration

Private dispute saving uses Google Sign-In and Cloud Firestore configured via `firebase-applet-config.json` and `firestore.rules`. Before sharing publicly, review and adjust `firestore.rules` and `firebase-blueprint.json` to match your deployment requirements.

## Publish Your First Package on NuGet with GitHub

> Note: This repository itself is a **TypeScript / React** web app (not a .NET package). If you want to publish a companion .NET/C# client or rules SDK for these skills to **NuGet** using **GitHub Actions**, follow these steps:

1. **Create a .NET class library** with package metadata in your `.csproj` file:

   ```xml
   <Project Sdk="Microsoft.NET.Sdk">
     <PropertyGroup>
       <TargetFramework>net8.0</TargetFramework>
       <PackageId>YourOrg.ClaimDisputeSkills</PackageId>
       <Version>0.1.0</Version>
       <Authors>Your Name</Authors>
       <Description>Deterministic insurance claim dispute models and deadline rules.</Description>
       <RepositoryUrl>https://github.com/YOUR_USER/YOUR_REPO</RepositoryUrl>
       <PackageLicenseExpression>MIT</PackageLicenseExpression>
       <PackageReadmeFile>README.md</PackageReadmeFile>
     </PropertyGroup>
     <ItemGroup>
       <None Include="README.md" Pack="true" PackagePath="\" />
     </ItemGroup>
   </Project>
   ```

2. **Add a NuGet API key secret in GitHub**:
   - Sign in at [nuget.org](https://www.nuget.org/), create an API key scoped to your package pattern (`Push new packages and package versions`).
   - In your GitHub repo, go to **Settings → Secrets and variables → Actions** and add a repository secret named `NUGET_API_KEY`.

3. **Add a GitHub Actions workflow** at `.github/workflows/publish-nuget.yml`:

   ```yaml
   name: Publish NuGet Package

   on:
     push:
       tags:
         - 'v*'

   jobs:
     publish:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4

         - name: Setup .NET
           uses: actions/setup-dotnet@v4
           with:
             dotnet-version: '8.0.x'

         - name: Restore, build, and test
           run: |
             dotnet restore
             dotnet build --configuration Release --no-restore
             dotnet test --configuration Release --no-build

         - name: Pack
           run: dotnet pack --configuration Release --no-build --output ./nupkg

         - name: Push to NuGet
           run: dotnet nuget push ./nupkg/*.nupkg --api-key ${{ secrets.NUGET_API_KEY }} --source https://api.nuget.org/v3/index.json --skip-duplicate
   ```

4. **Publish a release**:

   ```bash
   git tag v0.1.0
   git push origin v0.1.0
   ```

## License

MIT
