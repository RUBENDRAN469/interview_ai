# Contributing to InterviewIQ AI

Thank you for helping improve **InterviewIQ AI**! Please follow the guidelines below so the codebase remains reliable, honest, and secure.

## Development Workflow

1. Fork or branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Install dependencies separately inside `backend/` and `frontend/`:
   ```powershell
   cd backend; npm.cmd install
   cd ..\frontend; npm.cmd install
   ```
3. Copy `.env.example` to `.env` inside both `backend/` and `frontend/`. **Never commit `.env` files, real API keys, or private resumes.**

## Code & Security Standards

- **Validate Every Backend Boundary:** Add or update Zod schemas under `backend/src/validators/` and route them through `validateRequest`.
- **Keep AI Credentials Server-Side:** Never expose `AI_API_KEY` or `MONGODB_URI` to `frontend/`.
- **Honest Metrics Only:** Never fabricate evaluation scores, synthetic chart data, or hiring outcome guarantees when providers are unconfigured.
- **Audio & Document Privacy:** Keep microphone audio processing local to the browser and inspect uploaded files via magic-byte validation in memory.
- **Accessibility & Reduced Motion:** Support keyboard navigation, semantic headings, visible focus outlines, and `useReducedMotion()` / `prefers-reduced-motion`.

## Required Verification Before Opening a Pull Request

```powershell
# 1. Backend API, security, and workflow integration suites
cd backend
npm.cmd test

# 2. Frontend ESLint, production Vite build, and unit/bundle checks
cd ..\frontend
npm.cmd run lint
npm.cmd run build
npm.cmd test
```

Ensure all checks pass with zero errors and update [README.md](README.md), [docs/API.md](docs/API.md), or [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) whenever endpoints or setup steps change.
