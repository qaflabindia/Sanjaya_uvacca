# Sanjaya Uvacca - Implementation Plan

## Phase 1: Foundation & Core Constraints
- [x] **Project Initialization**
  - [x] Scaffold Next.js 14+ (App Router) project with TypeScript.
  - [x] Configure `tsconfig.json` for strict type safety.
  - [x] Set up minimal CSS Modules structure (Tailwind CSS v4 implemented).
  - [x] Initialize `Zod` and `XState` dependencies.
- [ ] **Data Layer (PostgreSQL Schema)**
  - [ ] Define `User`, `Session`, and `Event` tables.
  - [ ] Define `Curriculum` tables: `Module`, `Concept` (self-referencing prerequisites).
  - [ ] Define `Mastery` and `Misconception` tables.
  - [ ] Set up Prisma/Drizzle ORM and run initial migration.
- [x] **Typed Contracts (The "Packets")**
  - [x] Create `zod` schemas for `LessonPacket`, `ReteachPacket`, `ReviewPacket`.
  - [x] Export TS types from Zod schemas.
  - [ ] Implement validation utility with error reporting.

## Phase 2: The Brain (Orchestrator)
- [x] **State Machine Definition (XState)**
  - [x] Define states: `INITIATE`, `SYLLABUS`, `LESSON`, `GRADING`, `RETEACH`, `REVIEW`, `CAPSTONE`.
  - [x] Define events: `TOPIC_SELECTED`, `PROCEED`, `NOT_YET`, `SUBMITTED`, `GENERATED`.
  - [x] Implement guards (e.g., `canProceed`, `needsReteach`).
- [x] **Runtime Engine**
  - [x] Create the server-side `Orchestrator` class/module (`sanjayaMachine.ts`).
  - [x] Implement `nextAction(currentState, event)` -> `newState`.
  - [x] **Event Store / Persistence**: 
    - [x] In-memory Actor persistence (Hot Cache).
    - [x] File-system Session Persistence (`data/sessions`) for Resume/Bookmark capability.

## Phase 3: Curriculum & Content Generation
- [x] **LLM Gateway**
  - [x] Implement `ModelProvider` interface (abstraction over OpenAI/Anthropic - using Vercel AI SDK).
  - [x] create `PromptRegistry` (versioned prompts in `lib/ai/prompts.ts`).
- [x] **Syllabus Generation**
  - [x] Implement "Topic Normalization" pipeline.
  - [x] Implement "Draft Generation" (LLM -> JSON). **VERIFIED: Exhaustive TOC Generation (30-40 concepts).**
  - [x] **Optimization**: File-based Syllabus Caching (`data/syllabi`) implemented to prevent redundant API calls.
  - [x] Implement Graph Validator (DAG check, depth check).
  - [ ] Implement "Core vs Depth" path selector.
- [x] **Lesson Generation**
  - [x] Implement Context Builder (fetches prune context).
  - [x] Integrate `generateObject` with `LessonPacket` schema.
  - [ ] Implement "Schema Repair" loop (auto-retry on validation fail).

## Phase 4: Assessment & Mastery
- [ ] **Grading Engine**
  - [ ] Define `Rubric` schema and storage.
  - [x] Implement `Grader` service (LLM-as-Judge) - *Basic implementation in grading.ts*.
  - [ ] Implement "Anti-Gaming" checks (length, structure).
- [ ] **Mastery Logic**
  - [ ] Implement `MasteryCalculator` (decay, weighted updates).
  - [ ] Implement `ReviewScheduler` (spaced repetition logic).

## Phase 5: Client Layer (Web)
- [x] **UI Components (Atomic)**
  - [ ] Build `TypingStream` (text streaming).
  - [x] Build `SyllabusTree` (Sidebar Navigation with collapsible modules/concepts).
  - [x] Build `ChatBubble` (for lesson delivery).
  - [x] Build `ExercisePanel` (structured input).
- [x] **Session View**
  - [x] Integrate React with Orchestrator (Server Actions).
  - [x] Implement "Proceed / Not Yet" controls.
  - [x] Connect real-time updates (Syllabus progress).

## Phase 6: Safety & Observability
- [ ] **Safety Layer**
  - [ ] Implement domain risk classifier.
  - [ ] Implement refusal/reframe flow.
- [ ] **Drift Detection**
  - [ ] Implement simple logging for "Protocol Violations".
  - [ ] Create basic "Pedagogy Dashboard" (internal route).

## Phase 7: Polish & Deployment
- [ ] **Versioning**
  - [ ] Pin session versions.
- [ ] **Final Review**
  - [ ] Walkthrough of full 10-step protocol.
