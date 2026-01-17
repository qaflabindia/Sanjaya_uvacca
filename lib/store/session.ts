import { createActor, AnyActorRef } from 'xstate';
import { sanjayaMachine, SanjayaContext } from '../orchestrator/sanjayaMachine';
import fs from 'fs';
import path from 'path';

// Global Store holding LIVE ACTORS (not snapshots) to preserve async state/promises
const globalStore = global as unknown as { sessions: Map<string, AnyActorRef> };
if (!globalStore.sessions) globalStore.sessions = new Map();

const SESSIONS_DIR = path.join(process.cwd(), 'data', 'sessions');

// Ensure directory exists
if (!fs.existsSync(SESSIONS_DIR)) {
    fs.mkdirSync(SESSIONS_DIR, { recursive: true });
}

export async function getSessionActor(sessionId: string) {
    // 1. Check Memory (Hot Cache)
    if (globalStore.sessions.has(sessionId)) {
        return globalStore.sessions.get(sessionId)!;
    }

    // 2. Check Disk (Cold Resume)
    const sessionPath = path.join(SESSIONS_DIR, `${sessionId}.json`);
    let snapshot = undefined;

    if (fs.existsSync(sessionPath)) {
        try {
            const data = fs.readFileSync(sessionPath, 'utf-8');
            snapshot = JSON.parse(data);
            console.log(`[Session Resumed] Loaded session ${sessionId} from disk. Current State: ${JSON.stringify(snapshot?.value)}`);
        } catch (e) {
            console.error(`Failed to load session snapshot for ${sessionId}: `, e);
        }
    }

    // 3. Rehydrate or Create
    let actor;
    if (snapshot) {
        // Migration: Ensure new context keys exist in old snapshots
        const initialContext = (sanjayaMachine.config as any).context as SanjayaContext;
        snapshot.context = {
            ...initialContext,
            ...snapshot.context
        };
        actor = createActor(sanjayaMachine, { snapshot });
    } else {
        actor = createActor(sanjayaMachine);
    }

    // Auto-persist on every transition/context change
    actor.subscribe((state) => {
        saveSession(sessionId, actor);
    });

    actor.start();

    globalStore.sessions.set(sessionId, actor);
    return actor;
}

export async function saveSession(sessionId: string, actor: AnyActorRef) {
    // Persist to Disk
    try {
        const snapshot = actor.getSnapshot();
        const sessionPath = path.join(SESSIONS_DIR, `${sessionId}.json`);

        // We persist the entire snapshot object which XState can rehydrate from
        fs.writeFileSync(sessionPath, JSON.stringify(snapshot, null, 2));
    } catch (e) {
        console.error(`Failed to save session ${sessionId} to disk: `, e);
    }
    return actor.getSnapshot();
}

export async function createSession() {
    const sessionId = Math.random().toString(36).substring(7);
    const actor = createActor(sanjayaMachine);
    actor.start();

    // Ensure it's stored and saved immediately
    globalStore.sessions.set(sessionId, actor);
    await saveSession(sessionId, actor);

    return sessionId;
}

export async function listSessions() {
    if (!fs.existsSync(SESSIONS_DIR)) return [];

    const files = fs.readdirSync(SESSIONS_DIR);
    return files
        .filter(f => f.endsWith('.json'))
        .map(f => {
            try {
                const id = f.replace('.json', '');
                const filePath = path.join(SESSIONS_DIR, f);
                const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

                // Filter out corrupted/error sessions that never properly started
                if (data.status === 'error' || !data.context) return null;

                return {
                    id,
                    topic: data.context?.topic || 'Untitled Session',
                    updatedAt: fs.statSync(filePath).mtime.toISOString()
                };
            } catch (e) {
                return null;
            }
        })
        .filter(s => s !== null)
        .sort((a, b) => new Date(b!.updatedAt).getTime() - new Date(a!.updatedAt).getTime());
}

export async function deleteSession(sessionId: string) {
    const sessionPath = path.join(SESSIONS_DIR, `${sessionId}.json`);
    try {
        if (fs.existsSync(sessionPath)) {
            fs.unlinkSync(sessionPath);
        }
    } catch (e) {
        console.error(`Failed to delete session file ${sessionId}:`, e);
    }
    globalStore.sessions.delete(sessionId);
}
