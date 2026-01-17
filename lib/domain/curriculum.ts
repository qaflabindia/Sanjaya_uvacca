import { generateTypedPayload, LLMDebugInfo } from '../ai/gateway';
import { SYLLABUS_PROMPT } from '../ai/prompts';
import { Syllabus, SyllabusSchema } from '../schemas/curriculum';

import fs from 'fs';
import path from 'path';

export interface DomainResponse<T> {
    data: T;
    debug?: LLMDebugInfo;
}

export async function generateSyllabusForTopic(topic: string): Promise<DomainResponse<Syllabus>> {
    // 1. Check Cache
    const sanitizedTopic = topic.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const cacheDir = path.join(process.cwd(), 'data', 'syllabi');
    const cachePath = path.join(cacheDir, `${sanitizedTopic}.json`);

    try {
        if (fs.existsSync(cachePath)) {
            console.log(`[Cache Hit] Loading syllabus for "${topic}" from ${cachePath}`);
            const cachedContent = fs.readFileSync(cachePath, 'utf-8');
            return {
                data: JSON.parse(cachedContent),
                debug: {
                    system: "Loaded from cache.",
                    user: `Topic: ${topic}`,
                    timestamp: new Date().toISOString(),
                    response: "(Cached response)"
                }
            };
        }
    } catch (err) {
        console.warn("Cache read failed, proceeding to generation.", err);
    }

    // 2. Generate
    const systemPrompt = SYLLABUS_PROMPT.replace(/{{topic}}/g, topic);

    const result = await generateTypedPayload(
        SyllabusSchema,
        systemPrompt,
        `Perform Phase 2 (Deconstruction) for the topic: "${topic}".`
    );

    const draft = result.object;

    // 3. Validation
    const validationError = validateSyllabusGraph(draft);
    if (validationError) {
        console.warn("Syllabus Validation Failed:", validationError);
    }

    // 4. Save Cache
    try {
        if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
        fs.writeFileSync(cachePath, JSON.stringify(draft, null, 2));
        console.log(`[Cache Saved] Syllabus for "${topic}" saved to ${cachePath}`);
    } catch (err) {
        console.error("Failed to save syllabus cache:", err);
    }

    return { data: draft, debug: result.debug };
}

function validateSyllabusGraph(syllabus: Syllabus): string | null {
    const conceptIds = new Set(syllabus.concepts.map(c => c.id));

    // Check 1: All prerequisites exist
    for (const concept of syllabus.concepts) {
        for (const prereqId of concept.prerequisites) {
            if (!conceptIds.has(prereqId)) {
                return `Concept ${concept.id} has missing prerequisite ${prereqId}`;
            }
        }
    }

    // Check 2: Module integrity
    for (const mod of syllabus.modules) {
        for (const cid of mod.concept_ids) {
            if (!conceptIds.has(cid)) {
                return `Module ${mod.id} references missing concept ${cid}`;
            }
        }
    }

    return null; // Valid
}
