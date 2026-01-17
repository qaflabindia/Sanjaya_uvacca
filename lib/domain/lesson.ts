import { generateTypedPayload, LLMDebugInfo } from '../ai/gateway';
import { LESSON_PROMPT } from '../ai/prompts';
import { LessonPacket, LessonPacketSchema } from '../schemas/packets';
import { ConceptNode } from '../schemas/curriculum';
import { DomainResponse } from './curriculum';

import fs from 'fs';
import path from 'path';

export async function generateLessonForConcept(concept: ConceptNode, topic: string): Promise<DomainResponse<LessonPacket>> {

    // Cache Key: topic_conceptId (sanitized)
    const safeTopic = topic.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const safeId = concept.id;
    const cacheDir = path.join(process.cwd(), 'data', 'lessons');
    const cachePath = path.join(cacheDir, `${safeTopic}_${safeId}.json`);

    // 1. Check Cache
    try {
        if (fs.existsSync(cachePath)) {
            console.log(`[Cache Hit] Loading lesson for ${topic} / ${concept.title}`);
            const data = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
            return {
                data,
                debug: {
                    system: "Loaded from cache.",
                    user: `Concept: ${concept.title}`,
                    timestamp: new Date().toISOString(),
                    response: "(Cached response)"
                }
            };
        }
    } catch (e) {
        console.warn("Lesson Cache Miss/Error", e);
    }

    console.log(`[Generating] Lesson for ${concept.title} (${topic})...`);

    // Replace template variables in prompt
    const systemPrompt = LESSON_PROMPT
        .replace(/{{topic}}/g, topic)
        .replace(/{{conceptTitle}}/g, concept.title)
        .replace(/{{objective}}/g, concept.objective)
        .replace(/{{depthLevel}}/g, String(concept.depth_level));

    const userPrompt = `Perform Phase 3 (Instructional Loop) for the concept: "${concept.title}".`;

    console.time(`LessonGen_${safeId}`);

    const result = await generateTypedPayload(
        LessonPacketSchema,
        systemPrompt,
        userPrompt,
        JSON.stringify(concept) // Context
    );

    const packet = result.object;

    console.timeEnd(`LessonGen_${safeId}`);

    // 2. Save Cache
    try {
        if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
        fs.writeFileSync(cachePath, JSON.stringify(packet, null, 2));
    } catch (e) {
        console.error("Failed to save lesson cache", e);
    }

    return { data: packet, debug: result.debug };
}
