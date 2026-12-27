# Sanjaya Uvacca - The Recursive Mastery Tutor

[![Licence: CC BY-NC 4.0](https://img.shields.io/badge/Licence-CC%20BY--NC%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc/4.0/)

> **"One authoritative brain. Many replaceable clients. Zero protocol drift."**

A deterministic, mastery-first tutoring system implementing a strict 7-step pedagogical protocol with typed contracts, state machine control, and encrypted secret management.

---

## 🎯 What is Sanjaya?

Sanjaya is **not** a chatbot. It is a **deterministic instructional system** that:

- Enforces a **7-step mastery protocol** (Initiate → Syllabus → Lesson Loop → Review → Capstone → Reflection)
- Uses **XState** to guarantee protocol invariants (no drift, no shortcuts)
- Validates **all LLM outputs** against strict Zod schemas before rendering
- Implements **recursive reteaching** when learners struggle
- Tracks **mastery scores** and **misconceptions** explicitly
- Provides **AES-256-GCM encrypted** API key storage

---

## 🏗️ Architecture

### Core Principles (from the 10-Part Design)

1. **Invariant I1**: Protocol order is enforced by the Orchestrator, not the LLM
2. **Invariant I2**: Control plane is button-driven (Proceed / Not Yet)
3. **Invariant I3**: LLM outputs are validated, repaired, or rejected—never executed directly
4. **Invariant I4**: Session state is append-only for auditability
5. **Invariant I5**: Safety policy overrides pedagogy

### Tech Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Framework** | Next.js 14+ (App Router) | Full-stack TypeScript with Server Actions |
| **State Machine** | XState v5 | Deterministic protocol enforcement |
| **Validation** | Zod | Strict schema validation for all packets |
| **AI Gateway** | Vercel AI SDK | Provider-agnostic LLM integration |
| **Styling** | Vanilla CSS + CSS Modules | Premium glassmorphism aesthetics |
| **Encryption** | Node.js `crypto` (AES-256-GCM) | Secure API key storage |
| **Persistence** | In-memory (MVP) → PostgreSQL (Roadmap) | Session state management |

---

## 📁 Project Structure

```
Sanjaya_uvacca/
├── app/
│   ├── actions.ts              # Server Actions for Orchestrator
│   ├── globals.css             # Premium design tokens (HSL variables)
│   ├── layout.tsx              # Root layout
│   ├── page.tsx                # Landing page
│   ├── session/[id]/page.tsx   # Session view (dynamic route)
│   └── settings/
│       ├── actions.ts          # Vault management actions
│       └── page.tsx            # Encrypted key configuration UI
├── components/
│   └── SessionController.tsx   # Main reactive UI (state machine renderer)
├── lib/
│   ├── ai/
│   │   ├── gateway.ts          # LLM Gateway (provider abstraction)
│   │   └── prompts.ts          # System prompts (versioned)
│   ├── domain/
│   │   ├── curriculum.ts       # Syllabus generation + graph validation
│   │   ├── grading.ts          # LLM-as-Judge grading engine
│   │   └── lesson.ts           # Lesson packet generation
│   ├── orchestrator/
│   │   └── sanjayaMachine.ts   # XState machine (7-step protocol)
│   ├── schemas/
│   │   ├── curriculum.ts       # Syllabus graph schemas
│   │   └── packets.ts          # Typed contracts (LessonPacket, etc.)
│   ├── store/
│   │   └── session.ts          # In-memory session persistence
│   └── vault.ts                # AES-256-GCM encrypted secrets
├── master.key                  # (gitignored) Auto-generated encryption key
├── secrets.enc                 # (gitignored) Encrypted API keys
└── implementation_plan.md      # Development roadmap
```

---

## 🚀 Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure API Key (Secure Vault)

**Option A: Via UI (Recommended)**
```bash
npm run dev
# Visit http://localhost:3000
# Click "Vault Settings"
# Enter your OpenAI API Key (sk-...)
# It will be encrypted with AES-256-GCM and stored in secrets.enc
```

**Option B: Via Environment Variable**
```bash
cp .env.local.example .env.local
# Edit .env.local and add:
OPENAI_API_KEY=sk-...
```

> **Security Note**: The Vault generates a `master.key` on first use. Both `master.key` and `secrets.enc` are gitignored. Never commit these files.

### 3. Run Development Server

```bash
npm run dev
```

Visit **http://localhost:3000**

### 4. Start a Learning Session

1. Click **"Begin Session"**
2. Enter a topic (e.g., "Bayesian Statistics", "React Hooks", "Constitutional Law")
3. Review the generated syllabus (DAG of Modules → Concepts)
4. Click **"Approve Plan"**
5. Select a concept to begin the lesson loop

---

## 🎓 The 7-Step Protocol

```mermaid
graph TD
    A[1. Initiate] --> B[2. Syllabus Generation]
    B --> C[3. Lesson Loop]
    C --> D{Micro-Exercise}
    D -->|Pass| E[4. Proceed Gate]
    D -->|Fail| F[Recursive Reteach]
    F --> D
    E --> G{Module Complete?}
    G -->|No| C
    G -->|Yes| H[5. Module Review]
    H --> I{All Modules Done?}
    I -->|No| C
    I -->|Yes| J[6. Capstone]
    J --> K[7. Reflection]
```

### State Machine Guarantees

- **No skipping steps**: You cannot reach Capstone without completing all prerequisites
- **Bounded retries**: After 2 failed reteach attempts, the system falls back to prerequisite concepts
- **Explicit gates**: "Proceed" and "Not Yet" buttons are the only control inputs (no free-form "skip ahead" prompts)

---

## 🔐 Security Features

### Encrypted Vault

The `Vault` class (`lib/vault.ts`) implements:

- **AES-256-GCM** encryption (NIST-approved authenticated encryption)
- **Auto-generated master key** (32 random bytes, stored in `master.key`)
- **Tamper detection** via GCM authentication tags
- **Server-only** enforcement (cannot be imported in client components)

### Key Rotation

To rotate your API key:
1. Visit `/settings`
2. Enter new key
3. Old `secrets.enc` is overwritten atomically

To reset the vault entirely:
```bash
rm master.key secrets.enc
# Restart the app - a new master key will be generated
```

---

## 📊 Typed Contracts (Zod Schemas)

All LLM outputs are validated against strict schemas:

### LessonPacket
```typescript
{
  packet_type: 'lesson',
  concept_id: string,
  title: string,
  learning_objective: string,
  explanation: {
    metaphor_view: string,
    formal_view: string,
    worked_example?: string
  },
  socratic_probes: Probe[],  // 3-6 questions
  micro_exercise: Exercise,
  proceed_gate_prompt: string
}
```

### ReteachPacket
```typescript
{
  packet_type: 'reteach',
  concept_id: string,
  diagnosis: 'vocabulary_gap' | 'missing_prerequisite' | ...,
  alternate_explanation: {
    new_metaphor_view: string,
    different_formal_view: string,
    guided_reconstruction: string
  },
  micro_check: Exercise
}
```

**Validation Flow**:
1. LLM generates JSON
2. Zod validates against schema
3. If invalid → Repair prompt (max 2 retries)
4. If still invalid → Fallback template
5. Only valid packets reach the UI

---

## 🎨 Design System

### Color Tokens (HSL)

```css
--color-primary: 224 76% 48%;        /* Academic Blue */
--color-accent-success: 142 76% 36%; /* Mastery Green */
--color-text-main: 222 47% 11%;      /* Deep Navy */
```

### Premium Aesthetics

- **Glassmorphism**: `backdrop-filter: blur(12px)` on panels
- **Micro-animations**: Framer Motion for state transitions
- **Typography**: Inter (UI) + JetBrains Mono (code)
- **Dark Mode**: Automatic via `prefers-color-scheme`

---

## 🧪 Testing the System

### Manual Test Flow

1. **Topic**: "Supervised Learning"
2. **Expected Syllabus**: 
   - Module 1: Foundations (Regression, Classification)
   - Module 2: Evaluation (Overfitting, Cross-Validation)
   - Module 3: Advanced (Regularization, Ensemble Methods)
3. **Lesson Loop**:
   - Select "Linear Regression"
   - Read Metaphor + Formal views
   - Answer micro-exercise (e.g., "Explain y = mx + c in 3 bullets")
   - Click "Proceed" if confident, "Not Yet" if struggling
4. **Reteach Trigger**: Click "Not Yet" → System generates alternate explanation
5. **Module Review**: After completing all concepts in Module 1
6. **Capstone**: Integrative task across all modules

---

## 🛠️ Development Roadmap

### ✅ Phase 1: Foundation (Complete)
- [x] Next.js scaffolding
- [x] XState orchestrator
- [x] Zod schemas
- [x] LLM Gateway
- [x] Encrypted Vault

### ✅ Phase 2: Core Logic (Complete)
- [x] Syllabus generation
- [x] Lesson generation
- [x] Grading engine
- [x] Session UI

### 🚧 Phase 3: Persistence (In Progress)
- [ ] PostgreSQL schema
- [ ] Prisma/Drizzle ORM
- [ ] Event store (append-only logs)
- [ ] Mastery history tracking

### 📋 Phase 4: Advanced Features
- [ ] Spaced repetition scheduler
- [ ] Misconception library
- [ ] Coach Mode (teach-back export)
- [ ] Multi-topic learning plans

### 🔬 Phase 5: Production Hardening
- [ ] Authentication (Auth.js)
- [ ] Rate limiting
- [ ] Model provider fallbacks
- [ ] Observability dashboards

---

## 📖 Implementation Notes

### Why XState?

The 10-part design requires **deterministic state transitions**. XState provides:
- Visual state charts (debuggable)
- Type-safe context
- Actor model for async operations (LLM calls)
- Snapshot persistence

### Why Not LangChain/AutoGPT?

Those frameworks optimize for **agent autonomy**. Sanjaya optimizes for **pedagogical rigor**:
- No "chain of thought" loops that drift
- No tool-calling that bypasses the protocol
- No hidden prompt modifications

### Why Encrypted Vault?

Even in local dev:
- Prevents accidental key commits
- Demonstrates production-grade security patterns
- Enables safe key rotation
- Supports future multi-user deployments

---

## 🐛 Troubleshooting

### "Vault is empty" Error
**Cause**: No API key configured  
**Fix**: Visit `/settings` and enter your OpenAI key

### "Failed to decrypt vault"
**Cause**: `master.key` was deleted or corrupted  
**Fix**: Delete both `master.key` and `secrets.enc`, then reconfigure

### Session State Lost on Restart
**Cause**: In-memory storage (MVP limitation)  
**Fix**: Phase 3 will add PostgreSQL persistence

### Build Errors
```bash
# Clear Next.js cache
rm -rf .next
npm run build
```

---

## 📚 References

- **Design Document**: `SuperIntelligence.txt` (10-part specification)
- **Implementation Plan**: `implementation_plan.md`
- **XState Docs**: https://stately.ai/docs/xstate
- **Vercel AI SDK**: https://sdk.vercel.ai/docs

---

## 🤝 Contributing

This is a research prototype implementing a novel pedagogical architecture. Contributions should:

1. Preserve protocol invariants (no shortcuts)
2. Maintain type safety (all packets validated)
3. Follow the 10-part design principles
4. Include tests for state transitions

---

## 🙏 Acknowledgments

Built on the shoulders of:
- **XState** (David Khourshid)
- **Vercel AI SDK** (Vercel team)
- **Zod** (Colin McDonnell)
- The 10-part "Sanjaya Uvacca" design specification

---

**Status**: ✅ MVP Complete | 🚧 Database Layer In Progress | 📋 Production Roadmap Defined

## Licence

Free for individuals. Commercial use is prohibited.

This work is licensed under [Creative Commons Attribution-NonCommercial 4.0 International](https://creativecommons.org/licenses/by-nc/4.0/) (CC BY-NC 4.0). You may copy, share and adapt it for non-commercial purposes if you give credit. See [LICENSE](LICENSE).

Copies released earlier under ISC stay under ISC.
