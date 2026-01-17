'use server';

import { getSessionActor, createSession, saveSession } from '@/lib/store/session';
import { SanjayaEvent } from '@/lib/orchestrator/sanjayaMachine';

export async function initializeSessionAction() {
    return await createSession();
}

export async function getSessionStateAction(sessionId: string) {
    const actor = await getSessionActor(sessionId);
    const snapshot = actor.getSnapshot();

    console.log(`[Session State Request] ${sessionId} -> State: ${JSON.stringify(snapshot.value)}`);

    // Serialize for client (strip non-serializable internals)
    return {
        value: snapshot.value,
        context: {
            ...snapshot.context,
            // Ensure any potentially non-serializable data is handled if needed
        },
    };
}

export async function sendEventAction(sessionId: string, event: SanjayaEvent) {
    const actor = await getSessionActor(sessionId);
    console.log(`[Session Resumed] Loaded session ${sessionId} from disk. Current State: ${JSON.stringify(actor.getSnapshot().value)}`);

    console.log(`[Event Receive] ${sessionId} -> ${JSON.stringify(event)}`);
    actor.send(event);

    // Give synchronous actions a moment to process before snapshotting
    // Note: Async actors (invocations) will still be 'pending', but the machine 
    // will have correctly entered the drafting/delivery state.
    const snapshot = actor.getSnapshot();

    return {
        value: snapshot.value,
        context: JSON.parse(JSON.stringify(snapshot.context)) // Ensure clean serialization
    };
}

export async function getSessionsAction() {
    const { listSessions } = await import('@/lib/store/session');
    return await listSessions();
}

export async function deleteSessionAction(sessionId: string) {
    const { deleteSession } = await import('@/lib/store/session');
    return await deleteSession(sessionId);
}
