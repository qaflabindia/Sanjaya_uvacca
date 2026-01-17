# Sanjaya Uvacca - Technical Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                          │
│  (Next.js App Router + React Client Components)                │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                      SERVER ACTIONS                             │
│  • initializeSessionAction()                                    │
│  • sendEventAction(sessionId, event)                            │
│  • getSessionStateAction(sessionId)                             │
│  • saveApiKeyAction(formData)                                   │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                    ORCHESTRATOR (XState)                        │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  States:                                                  │ │
│  │  • INIT → TOPIC_CONFIRM                                  │ │
│  │  • SYLLABUS_DRAFTING → SYLLABUS_REVIEW                   │ │
│  │  • LEARNING_LOOP:                                        │ │
│  │    - concept_selection                                   │ │
│  │    - lesson_delivery                                     │ │
│  │    - awaiting_exercise                                   │ │
│  │    - grading                                             │ │
│  │    - gate (Proceed / Not Yet)                            │ │
│  │    - reteach                                             │ │
│  │  • MODULE_REVIEW → CAPSTONE → REFLECTION → DONE         │ │
│  └───────────────────────────────────────────────────────────┘ │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ├─────────────┬──────────────┬──────────────┐
                 ▼             ▼              ▼              ▼
         ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
         │Curriculum│  │  Lesson  │  │ Grading  │  │  Vault   │
         │  Domain  │  │  Domain  │  │  Domain  │  │          │
         └─────┬────┘  └─────┬────┘  └─────┬────┘  └─────┬────┘
               │             │              │             │
               ▼             ▼              ▼             ▼
         ┌─────────────────────────────────────────────────────┐
         │              LLM GATEWAY                            │
         │  • generateTypedPayload<T>(schema, prompt)         │
         │  • Schema Validation (Zod)                         │
         │  • Repair Loop (max 2 retries)                     │
         │  • Fallback Templates                              │
         └────────────────┬────────────────────────────────────┘
                          │
                          ▼
         ┌─────────────────────────────────────────────────────┐
         │           VERCEL AI SDK                             │
         │  • Provider Abstraction (OpenAI/Anthropic/etc)     │
         │  • generateObject() with JSON mode                 │
         └────────────────┬────────────────────────────────────┘
                          │
                          ▼
                    ┌──────────┐
                    │  OpenAI  │
                    │  GPT-4   │
                    └──────────┘
```

---

## Data Flow: Lesson Generation

```
1. User clicks "Start.Concept" button
   │
   ▼
2. SessionController → sendEventAction({ type: 'Start.Concept', conceptId })
   │
   ▼
3. XState Machine transitions: concept_selection → lesson_delivery
   │
   ▼
4. Machine invokes 'generateLesson' actor
   │
   ▼
5. Actor calls: generateLessonForConcept(concept)
   │
   ▼
6. Domain layer calls: generateTypedPayload(LessonPacketSchema, prompt)
   │
   ▼
7. Gateway calls: generateObject({ model, schema, prompt })
   │
   ▼
8. Vercel AI SDK → OpenAI API (JSON mode)
   │
   ▼
9. Response validated against LessonPacketSchema (Zod)
   │
   ├─ Valid → Return packet
   │
   └─ Invalid → Repair prompt → Retry (max 2x) → Fallback template
   │
   ▼
10. Machine transitions: lesson_delivery → awaiting_exercise
    │
    ▼
11. Context updated: currentPacket = LessonPacket
    │
    ▼
12. SessionController re-renders with new packet
    │
    ▼
13. User sees: Metaphor + Formal + Probes + Exercise
```

---

## Security Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    SETTINGS UI (/settings)                      │
│  User enters: sk-abc123...                                      │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│              saveApiKeyAction (Server Action)                   │
│  Vault.setOpenAIKey(apiKey)                                     │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                      VAULT (lib/vault.ts)                       │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │ 1. Check for master.key                                   │ │
│  │    ├─ Exists → Load 32-byte key                           │ │
│  │    └─ Missing → Generate crypto.randomBytes(32)           │ │
│  │                                                            │ │
│  │ 2. Encrypt API Key                                        │ │
│  │    • Algorithm: AES-256-GCM                               │ │
│  │    • IV: 12 random bytes                                  │ │
│  │    • Auth Tag: GCM authentication                         │ │
│  │                                                            │ │
│  │ 3. Write to secrets.enc                                   │ │
│  │    {                                                       │ │
│  │      "iv": "hex",                                         │ │
│  │      "data": "encrypted_hex",                             │ │
│  │      "tag": "auth_tag_hex"                                │ │
│  │    }                                                       │ │
│  └───────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                 │
                 ▼
         ┌──────────────┐        ┌──────────────┐
         │ master.key   │        │ secrets.enc  │
         │ (gitignored) │        │ (gitignored) │
         └──────────────┘        └──────────────┘
```

### Decryption Flow

```
1. LLM Gateway needs API key
   │
   ▼
2. Vault.getOpenAIKey()
   │
   ├─ Check process.env.OPENAI_API_KEY (Priority 1)
   │  └─ If exists → Return immediately
   │
   └─ Read secrets.enc (Priority 2)
      │
      ▼
3. Load master.key
   │
   ▼
4. Decrypt with AES-256-GCM
   │
   ├─ Verify auth tag (tamper detection)
   │
   └─ Return decrypted key
```

---

## State Machine Transitions

```
┌──────────┐  TOPIC.CONFIRM   ┌──────────────────┐
│   INIT   │─────────────────▶│SYLLABUS_DRAFTING │
└──────────┘                  └────────┬─────────┘
                                       │ onDone
                                       ▼
                              ┌─────────────────┐
                              │SYLLABUS_REVIEW  │
                              └────────┬────────┘
                                       │ SYLLABUS.APPROVE
                                       ▼
                              ┌─────────────────┐
                              │ LEARNING_LOOP   │
                              │  ┌────────────┐ │
                              │  │concept_sel │ │
                              │  └──────┬─────┘ │
                              │         │Start.Concept
                              │         ▼       │
                              │  ┌────────────┐ │
                              │  │lesson_deliv│ │
                              │  └──────┬─────┘ │
                              │         │onDone │
                              │         ▼       │
                              │  ┌────────────┐ │
                              │  │awaiting_ex │ │
                              │  └──────┬─────┘ │
                              │         │EXERCISE.SUBMIT
                              │         ▼       │
                              │  ┌────────────┐ │
                              │  │  grading   │ │
                              │  └──────┬─────┘ │
                              │         │onDone │
                              │    ┌────┴────┐  │
                              │    │         │  │
                              │  pass      fail │
                              │    │         │  │
                              │    ▼         ▼  │
                              │  ┌────┐  ┌─────┐│
                              │  │gate│  │retch││
                              │  └─┬──┘  └──┬──┘│
                              │    │        │   │
                              │ PROCEED  NOT_YET│
                              │    │        │   │
                              │    └────┬───┘   │
                              │         │       │
                              │    (loop back)  │
                              └─────────────────┘
```

---

## Packet Validation Pipeline

```
┌─────────────────────────────────────────────────────────────────┐
│                    LLM RAW OUTPUT                               │
│  { "concept_id": "...", "title": "...", ... }                   │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│              ZOD SCHEMA VALIDATION                              │
│  LessonPacketSchema.parse(output)                               │
└────────────────┬────────────────────────────────────────────────┘
                 │
            ┌────┴────┐
            │         │
          Valid    Invalid
            │         │
            ▼         ▼
    ┌──────────┐  ┌──────────────────────────────────────┐
    │  ACCEPT  │  │  REPAIR LOOP                         │
    │  PACKET  │  │  1. Extract validation errors        │
    └──────────┘  │  2. Generate repair prompt           │
                  │  3. Re-call LLM with errors + schema │
                  │  4. Retry (max 2 attempts)           │
                  └────────────┬─────────────────────────┘
                               │
                          ┌────┴────┐
                          │         │
                        Fixed    Still Invalid
                          │         │
                          ▼         ▼
                    ┌──────────┐  ┌──────────────┐
                    │  ACCEPT  │  │  FALLBACK    │
                    │  PACKET  │  │  TEMPLATE    │
                    └──────────┘  └──────────────┘
```

---

## File System Layout

```
Sanjaya_uvacca/
│
├── app/                          # Next.js App Router
│   ├── actions.ts                # Orchestrator Server Actions
│   ├── globals.css               # Design System (HSL tokens)
│   ├── layout.tsx                # Root Layout
│   ├── page.tsx                  # Landing Page
│   │
│   ├── session/[id]/             # Dynamic Session Route
│   │   └── page.tsx              # Session View (renders SessionController)
│   │
│   └── settings/                 # Vault Configuration
│       ├── actions.ts            # saveApiKeyAction, checkVaultStatusAction
│       └── page.tsx              # Encrypted Key Input UI
│
├── components/
│   └── SessionController.tsx     # Main UI (state machine renderer)
│
├── lib/
│   ├── ai/
│   │   ├── gateway.ts            # LLM Gateway (Vercel AI SDK wrapper)
│   │   └── prompts.ts            # Versioned System Prompts
│   │
│   ├── domain/                   # Business Logic Layer
│   │   ├── curriculum.ts         # generateSyllabusForTopic()
│   │   ├── grading.ts            # gradeSubmission()
│   │   └── lesson.ts             # generateLessonForConcept()
│   │
│   ├── orchestrator/
│   │   └── sanjayaMachine.ts     # XState Machine (7-step protocol)
│   │
│   ├── schemas/                  # Zod Schemas (Typed Contracts)
│   │   ├── curriculum.ts         # Syllabus, Module, Concept
│   │   └── packets.ts            # LessonPacket, ReteachPacket, etc.
│   │
│   ├── store/
│   │   └── session.ts            # In-memory Session Persistence
│   │
│   └── vault.ts                  # AES-256-GCM Encrypted Secrets
│
├── master.key                    # (gitignored) Auto-generated encryption key
├── secrets.enc                   # (gitignored) Encrypted API keys
│
├── README.md                     # Full Documentation
├── QUICKSTART.md                 # 5-Minute Setup Guide
└── implementation_plan.md        # Development Roadmap
```

---

## Key Design Decisions

### 1. Why XState over Redux/Zustand?
**Requirement**: Deterministic state transitions with no drift  
**Solution**: XState enforces allowed transitions via state chart  
**Benefit**: Impossible to skip protocol steps or enter invalid states

### 2. Why Zod over TypeScript alone?
**Requirement**: Runtime validation of LLM outputs  
**Solution**: Zod validates at runtime + generates TypeScript types  
**Benefit**: Type safety at compile time AND runtime safety

### 3. Why AES-256-GCM over simpler encryption?
**Requirement**: Tamper-proof secret storage  
**Solution**: GCM provides authenticated encryption (detects modifications)  
**Benefit**: Cannot silently corrupt secrets

### 4. Why Server Actions over API Routes?
**Requirement**: Type-safe client-server communication  
**Solution**: Server Actions are fully typed and co-located  
**Benefit**: No manual API contract maintenance

### 5. Why In-Memory Storage (MVP)?
**Requirement**: Fast iteration without DB setup  
**Solution**: Global Map in Node.js process  
**Limitation**: Sessions lost on restart (acceptable for prototype)  
**Roadmap**: PostgreSQL in Phase 3

---

## Performance Characteristics

| Operation | Latency | Bottleneck |
|-----------|---------|------------|
| Syllabus Generation | 10-20s | LLM (GPT-4) |
| Lesson Generation | 5-15s | LLM (GPT-4) |
| Grading | 3-8s | LLM (GPT-4) |
| State Transition | <10ms | XState (in-memory) |
| Vault Encryption | <5ms | Node.js crypto |
| Vault Decryption | <5ms | Node.js crypto |

### Optimization Opportunities (Future)
- Cache syllabus templates for common topics
- Use GPT-3.5-Turbo for grading (faster, cheaper)
- Parallel lesson generation for multiple concepts
- Streaming LLM responses (partial rendering)

---

## Security Threat Model

### Threats Mitigated
✅ **API Key Exposure**: Encrypted at rest, never logged  
✅ **Prompt Injection**: User text never merged into control context  
✅ **Protocol Bypass**: XState enforces state transitions  
✅ **Schema Drift**: Zod validates all LLM outputs  

### Threats NOT Mitigated (Out of Scope for MVP)
❌ **Multi-user Auth**: No user accounts yet  
❌ **Rate Limiting**: No DoS protection  
❌ **Audit Logging**: No persistent event store  
❌ **Key Rotation**: Manual process (delete + reconfigure)  

### Production Hardening Roadmap
- [ ] Add Auth.js for user sessions
- [ ] Implement rate limiting (per-user)
- [ ] Add PostgreSQL event store (append-only)
- [ ] Implement automatic key rotation
- [ ] Add Content Security Policy headers
- [ ] Enable HTTPS in production

---

## Monitoring & Observability (Future)

### Planned Metrics
- **Pedagogical**: Mastery improvement curves, reteach frequency
- **System**: Packet validation failure rate, LLM latency
- **Safety**: Refusal counts, domain risk triggers

### Planned Dashboards
1. **Pedagogy Dashboard**: Concept difficulty heatmap
2. **System Health**: Model call success rates
3. **Governance**: Safety event logs

---

**Architecture Status**: ✅ Complete | 🚧 Database Layer Pending | 📋 Observability Planned
