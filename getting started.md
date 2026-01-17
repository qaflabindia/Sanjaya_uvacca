# Getting Started with Sanjaya Uvacca

Sanjaya Uvacca is a recursive mastery tutor designed to help you deconstruct and master complex topics through atomic learning paths and AI-driven micro-exercises.

## Prerequisites

Before setting up the project, ensure you have the following installed:

- **Node.js**: Version 18.x or later (Recommended: v20+)
- **npm**: Version 9.x or later
- **OpenAI API Key**: A valid API key with access to `gpt-4o` or higher.

## Tech Stack

This application is built with a modern, high-performance stack:

- **Framework**: [Next.js 16 (App Router)](https://nextjs.org/)
- **Language**: [TypeScript](https://www.typescript.org/)
- **State Management**: [XState v5](https://stately.ai/docs/xstate) (Statechart-driven orchestration)
- **AI Integration**: [Vercel AI SDK](https://sdk.vercel.ai/docs) with OpenAI
- **Styling**: Tailwind CSS 4.0
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Validation**: Zod (Schema-accurate AI payloads)

## Installation & Setup

Follow these steps to get your local environment running:

### 1. Clone the Repository
```bash
git clone <repository-url>
cd sanjaya_uvacca
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env.local` file in the root directory and add your OpenAI API key:
```bash
cp .env.local.example .env.local
```
Then edit `.env.local` and replace the placeholder with your actual key:
```env
OPENAI_API_KEY=your_actual_key_here
```

### 4. Run the Development Server
```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000).

## Project Structure

A high-level overview of the codebase organization:

- **`/app`**: Next.js App Router directory.
    - `actions.ts`: Server-side actions for AI interaction and session management.
    - `session/[id]/page.tsx`: The main dynamic learning environment.
    - `page.tsx`: Dashboard for session management and "Polymath" session switching.
- **`/lib`**: Core logic and utilities.
    - `/orchestrator`: Contains `sanjayaMachine.ts`, the XState v5 engine that drives the tutor's logic.
    - `/ai`: Gateway for LLM calls and structured prompts (`prompts.ts`).
    - `/domain`: Business logic for curriculum construction, lesson delivery, and grading.
    - `/schemas`: Zod definitions for structured AI outputs and system data.
    - `/store`: File-system backed session persistence logic.
- **`/components`**: UI components.
    - `SessionController.tsx`: The main interactive terminal for learning.
    - `SyllabusSidebar.tsx`: Visualizes the mastery progress and syllabus hierarchy.
    - `/ui`: Accessible primitive components.

## Data & Artifacts

The system generates and persists several types of artifacts in the `/data` directory:

### 1. Learning Artifacts (`/data/syllabi` & `/data/lessons`)
These are **topic-centric** artifacts. Once the AI generates a syllabus or a lesson for a specific concept, it is cached here. 
- **Efficiency**: Shared across all users/sessions studying the same topic.
- **Structure**: JSON files containing concept hierarchies, instructional content, and micro-exercises.

### 2. Session Context (`/data/sessions`)
These are **user-centric** artifacts.
- **Snapshot**: Fingerprint-named JSON files (e.g., `dfjlr.json`) containing the complete XState snapshot.
- **Persistence**: Includes current mastery scores, lesson progress, and last-viewed context.
- **Resumption**: Allows the tutor to pick up exactly where you left off, even after a server restart.

### 3. Debug Artifacts (`llm_exchange.log`)
A chronological log of all communications between the tutor and the LLM. 
- Use this to audit prompts, inspect raw AI JSON responses, and debug state transitions.
- Viewable in-app via the **"Inspect AI"** button in any active session.

## Configuration

- **`.env.local`**: Stores your `OPENAI_API_KEY`.
- **`next.config.mjs`**: Standard Next.js config (configured for Turbopack in dev).
- **`tsconfig.json`**: Strict TypeScript configuration for type safety across AI payloads.
