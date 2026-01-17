import { createOpenAI } from '@ai-sdk/openai';
import { generateObject, generateText } from 'ai';
import { z } from 'zod';
import { Vault } from '../vault';
import fs from 'fs';
import path from 'path';

// Provider Setup (Abstracted)
// In a real app, strict error handling for missing keys is needed.
const openai = createOpenAI({
    apiKey: Vault.getOpenAIKey(),
});

export const sanjayaModel = openai('gpt-4o'); // Pinned model version

// Debug Info Interface
export interface LLMDebugInfo {
    system: string;
    user: string;
    context?: string;
    response?: any;
    timestamp: string;
}

export interface TypedPayloadResponse<T> {
    object: T;
    debug: LLMDebugInfo;
}

// Typed Gateway Wrapper
export async function generateTypedPayload<T>(
    schema: z.ZodSchema<T>,
    systemPrompt: string,
    userPrompt: string,
    context?: string
): Promise<TypedPayloadResponse<T>> {
    const logPath = path.join(process.cwd(), 'llm_exchange.log');
    const timestamp = new Date().toISOString();

    // Log Request
    const requestLog = `\n\n[${timestamp}] REQUEST:\nSystem: ${systemPrompt.substring(0, 200)}...\nUser: ${userPrompt}\nContext: ${context || 'None'}\n----------------------------------\n`;
    fs.appendFileSync(logPath, requestLog);

    try {
        const result = await generateObject({
            model: sanjayaModel,
            schema: schema,
            system: systemPrompt,
            prompt: `${userPrompt}\n\nContext:\n${context || ''}`,
            mode: 'json', // Enforce strict JSON mode
        });

        // Log Response
        const responseLog = `\n[${new Date().toISOString()}] RESPONSE:\n${JSON.stringify(result.object, null, 2)}\n----------------------------------\n`;
        fs.appendFileSync(logPath, responseLog);

        return {
            object: result.object,
            debug: {
                system: systemPrompt,
                user: userPrompt,
                context: context,
                response: result.object,
                timestamp
            }
        };
    } catch (error: any) {
        const errorLog = `\n[${new Date().toISOString()}] ERROR:\n${error.message}\n${JSON.stringify(error, null, 2)}\n----------------------------------\n`;
        fs.appendFileSync(logPath, errorLog);
        console.error("LLM Generation Error:", error);
        throw error;
    }
}
