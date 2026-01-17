import { SolutionPacketSchema, type SolutionPacket } from "../schemas/packets";
import { generateTypedPayload } from "../ai/gateway";
import { SOLUTION_PROMPT } from "../ai/prompts";
import { DomainResponse } from "./curriculum";

/**
 * Generates an AI solution for a given exercise prompt.
 */
export async function generateSolutionForExercise(
    exercisePrompt: string,
    topic: string,
    conceptTitle?: string,
    metaphor?: string
): Promise<DomainResponse<SolutionPacket>> {
    console.log(`[Backend] Generating solution for: ${conceptTitle || topic} (Theme: ${metaphor || 'None'})`);
    console.time("generateSolutionForExercise");

    const systemPrompt = SOLUTION_PROMPT
        .replace("{{topic}}", topic)
        .replace("{{conceptTitle}}", conceptTitle || "N/A")
        .replace("{{metaphor}}", metaphor || "N/A")
        .replace("{{prompt}}", exercisePrompt);

    const result = await generateTypedPayload(
        SolutionPacketSchema,
        systemPrompt,
        `Generate solution for: ${exercisePrompt}`
    );

    console.timeEnd("generateSolutionForExercise");

    return {
        data: result.object,
        debug: result.debug
    };
}
