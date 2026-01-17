import { generateTypedPayload, LLMDebugInfo } from '../ai/gateway';
import { GRADING_PROMPT } from '../ai/prompts';
import { z } from 'zod';
import { ExerciseSchema } from '../schemas/packets';
import { DomainResponse } from './curriculum';

export const GradingResultSchema = z.object({
    score: z.number().min(0).max(1),
    feedback: z.string(),
    passed: z.boolean(),
    detected_misconceptions: z.array(z.string())
});

export type GradingResult = z.infer<typeof GradingResultSchema>;
export type Exercise = z.infer<typeof ExerciseSchema>;

export async function gradeSubmission(
    exercise: Exercise,
    answer: string,
    topic: string
): Promise<DomainResponse<GradingResult>> {
    const systemPrompt = GRADING_PROMPT
        .replace(/{{topic}}/g, topic)
        .replace(/{{prompt}}/g, exercise.prompt)
        .replace(/{{answer}}/g, answer);

    const userPrompt = `Evaluate the answer for the "${topic}" exercise.`;

    const result = await generateTypedPayload(
        GradingResultSchema,
        systemPrompt,
        userPrompt
    );

    return { data: result.object, debug: result.debug };
}
