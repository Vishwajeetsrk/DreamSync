# DreamSync

AI-powered career guidance, ATS resume builder, career roadmaps, portfolio generation, community hub, and wellbeing support built with **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Firebase**, **Supabase**, and **Upstash Redis**.

Live URL: https://dreamssync.vercel.app

## Key Features

### Career & Wellbeing Tools
- **Best Career Finder (`/ikigai`)** — 4-quadrant Ikigai career analysis
- **AI Career Roadmap (`/roadmap`)** — Phased 90-day learning plans with free resources
- **Resume Builder (`/resume-builder`)** — Live preview, AI summary/bullet assistance, PDF/DOCX import & export
- **ATS Score Check (`/ats-check`)** — PDF upload with magic-byte verification and AI feedback
- **LinkedIn Guide (`/linkedin`)** — Headline, About, skills, and recruiter outreach optimization
- **Auto Portfolio (`/portfolio`)** — Multi-theme portfolio generator with XSS-safe HTML export
- **AI Career Agent (`/career-agent`)** — Direct career Q&A with optional real-time web search grounding
- **Mental Health AI — Serenity (`/mental-health`)** — Empathetic, private, uncached conversations with iCall helpline awareness
- **Govt Docs & Free Resources (`/documents`)** — Curated guides and learning links

### Platform & Operations
- **Admin Command Center (`/admin`)** — Protected server-side via verified Firebase RS256 JWT / NextAuth + DB role & `ADMIN_EMAILS`:
  - **Overview** — Draggable KPI widgets, live service latency (`Supabase`, `Upstash Redis`, `Firebase Admin`, `4/4 AI Providers`)
  - **Users & Roles** — Full CRUD (`Add User` with email only required, `Edit`, `Reset Password` via link or direct set, `Suspend/Unsuspend`, `Delete`, `+50 Credits`, CSV export), auto-detected duplicate **Merge** tool across Google/GitHub/Email, and total AI credit pool summary
  - **Blog Studio (Advanced Block Editor)** — Structured 18-block editor (`RichBlockEditor`) with zero browser `prompt`/`alert`/`confirm` dialogs, drag & drop, Undo/Redo, Revision History, **`Ctrl/Cmd + K` Command Palette**, **`Ctrl/Cmd + S` save**, typography controls (font family, size, weight, line-height, justify, colors, symbols), tables, SVG charts, OpenStreetMap maps, infographics, code blocks (18 languages, copy, download, fullscreen), cover upload, **Content Health Score (`0–100`)**, **Duplicate Post**, **Desktop/Tablet/Mobile** preview, permission-gated **DreamSync AI Editor**, Google SERP & Social/WhatsApp link previews
  - **Email Studio** — Editable branded templates (`Welcome`, `Quota Alert`, `Support`, `Broadcast`) powered by Resend with live HTML preview & test send
  - **Community & Jobs** — Full CRUD for WhatsApp/Telegram/Discord/Meetup groups and opportunities synced live to `/community`
  - **Site & CMS** — Global hide/unhide toggles for navigation, footer, `/donate` (Support Us card & page & sitemap), and `Community Chat (24h)`, feature visibility & maintenance toggles, editable impact stats, social links, FAQs, About page copy/cards (live-synced to `/about`), and Core Team manager with compressed photo upload
  - **Feedback & Reviews** — Approved community voices with user profile icons & animated 1–5 star ratings, auto-compressed bug screenshot lightbox preview, and admin publish control
  - **Fix Center** — Live diagnostics & AI 429/quota limit alerts ordered `CRITICAL → LOW`
  - **AI Skills** — Live enable/disable toggles, prompt editing, and credit cost controls
  - **Connectors** — Honest status reporting (`HEALTHY` / `CONFIGURED` / `CONNECTED` / `DISCONNECTED` / `NOT_CONFIGURED`)
  - **Audit Logs** — Immutable admin mutation history
- **24-Hour Community Chat (`/community`)** — Auto-expiring peer chat (`expiresAt = createdAt + 24h`, Redis TTL `86400s`, automatic pruning on every read/write), animated `framer-motion` UI, categorized 200+ **Emoji picker**, live **GIF search / direct GIF URLs** (`GIPHY_API_KEY` or `TENOR_API_KEY` optional), colored reaction pills + custom emoji reactions, reply previews, profile avatars, and admin controls (**Pin/Unpin**, **Delete**, **Clear All**, **Hide/Unhide**). Includes strict client + server moderation ([src/lib/community-moderation.ts](src/lib/community-moderation.ts)) blocking profanity, mobile/phone numbers, emails, UPI IDs, Aadhaar/PAN/IFSC/bank details, OTPs/passwords/API keys, and legal/confidential content.
- **Official Brand Assets & PWA** — Exact unmodified DreamSync logo (`/logo/DreamSync-logo-original.png`) and icon marks (`16/32/48/180/192/512`) installed byte-for-byte into `src/app/icon.png`, `src/app/apple-icon.png`, and `src/app/manifest.ts` with OpenGraph/Twitter branding.
- **Global Feedback & Motion System** — `ToastProvider` (`useToast`), standardized `ActionFeedback` primitives (`ActionButton`, `InlineStatus`, `SkeletonCard`, `EmptyState`, `ErrorState`, `SaveIndicator`), `prefers-reduced-motion`-safe motion primitives (`FadeContent`, `BlurText`, `SpotlightCard`), `@react-bits` registry (`components.json`), and `shadcn` MCP config (`.agents/mcp_config.json`).
- **Real Career Readiness Score (`0–100`) & 2026–2027 AI Grounding** — Dashboard computes a real score across identity/photo, bio, skills, LinkedIn/GitHub, uploaded resume PDF, and live AI usage (`/api/usage`). All AI prompts & **DreamSync Guide** are updated for `2026` & upcoming `2027` with live Serper web grounding (`5s` timeout fallback to AI) and sanitized direct links.
- **Global Media Compression & Uploads** — Shared client-side compressor ([src/lib/media-compress.ts](src/lib/media-compress.ts)) using high-quality WebP (with JPEG fallback) that accepts raw phone/camera photos up to **15 MB** and compresses them automatically (`avatar: 512px`, `team: 640px`, `portfolio: 1024px`, `hd: 1600px`). PDF resumes support up to **10 MB** direct to Firebase Storage (**3 MB** safe base64 fallback for serverless endpoints).
- **Profile & Account Settings (`/profile`)** — Authenticated Firestore + `/api/profile` fallback sync, synced `updateProfile` (`displayName`/`photoURL`), compressed avatar uploads, PDF resume management, password update with optional re-authentication (`autoComplete` compliant), persisted language/timezone preferences, and safe account deletion (deletes Auth user before wiping profile doc).
- **Blog & SEO** — Public `/blog`, `/blog/[slug]`, dynamic `/sitemap.xml` (respects hidden `/donate`), `/robots.txt`, OpenGraph/Twitter preview images, JSON-LD `WebApplication` & `Article` schema, custom `404`, and DreamSync `icon.png` / `apple-icon.png`
- **DPDP Legal Center** — `/legal` (with scroll-to-accept Terms dialog, Community Chat 24-hour & zero-PII rules, and media compression disclosure), `/privacy` (DPDP Act 2023/2025 + zero-GPS disclosure + consent-gated Firebase Analytics), `/terms`, `/refund-policy`, and Cookie Consent banner
- **Mobile & Responsive UX** — Tuned down to compact `360px–420px` Android screens (e.g., Realme 12x 5G) with animated `BottomNavBar`, live on-page spotlight `OnboardingTour`, and `NetworkStatusBanner` for offline/reconnect detection

## AI Multi-Provider Gateway
Failover chain in [src/lib/ai.ts](src/lib/ai.ts) with 18s per-provider timeout, SHA-256 response caching (bypassed for `/api/mental-health`), prompt sanitization, and per-provider quota/429 tracking:
1. **Groq** (`openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-20b`)
2. **Gemini** (`gemini-3.1-flash-lite`, `gemini-flash-lite-latest`)
3. **OpenRouter** (free models)
4. **OpenAI** (`gpt-5.2`, `gpt-5.5`)

## Local Setup & Scripts

```bash
npm install
npm run dev      # Start development server
npm run test     # Run automated security & credit ledger tests (node --test)
npx tsc --noEmit # Strict TypeScript typecheck
npm run build    # Production build
```

## Database Migration (Supabase)
Run [supabase/migrations/001_init_dreamsync.sql](supabase/migrations/001_init_dreamsync.sql) in the Supabase SQL Editor to configure `profiles` (adapted to PK `uid`), `admin_audit_logs`, `ai_credit_accounts`, `ai_credit_reservations`, `ai_skills`, `feedback_reports`, and `blog_posts` with Row-Level Security (RLS).

## Required Environment Variables
Set in `.env.local` (local, never commit) and **Vercel → Settings → Environment Variables**:

- **Firebase Client:** `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_DATABASE_URL`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`
- **Firebase Admin:** `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_DATABASE_URL`, `FIREBASE_PRIVATE_KEY`
- **Supabase:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **Redis & Rate Limiting:** `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (bounded in-memory fallback included)
- **AI Providers:** `GROQ_API_KEY`, `GOOGLE_API_KEY`, `OPENROUTER_API_KEY`, `OPENAI_API_KEY`
- **Auth & Admin:** `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `ADMIN_EMAILS`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`
- **Email, Search & GIFs (Optional):** `RESEND_API_KEY`, `SERPER_API_KEY`, `GIPHY_API_KEY` or `TENOR_API_KEY` (for live Community Chat GIF search)

## Security Highlights
- Ownership & RBAC enforced server-side (`requireAuth`, `requireAdmin`)
- Strict `escapeHtml`, `sanitizeUrl`, and `getSafeRedirectPath` protections
- PDF/DOCX/DOC magic-byte upload validation + 10 MB Storage / 3 MB fallback / 5 MB parse limits + 15 MB auto-compressed image inputs
- Server-side Community Chat moderation (blocks profanity, phone numbers, emails, UPI, Aadhaar/PAN/IFSC, OTPs/API keys, and legal/confidential content) + 24-hour auto-expiry
- Global live admin visibility controls synced across Navbar, Footer, Profile, Donate page, Community Chat, and `sitemap.xml`
- HMAC-SHA256 OAuth CSRF state signing/verification
- Atomic AI Credit Ledger (`Reserve → Execute → Settle / Release`)
- Security headers + `Cross-Origin-Opener-Policy: same-origin-allow-popups` + `/__/auth/:path*` same-origin Firebase proxy rewrite
