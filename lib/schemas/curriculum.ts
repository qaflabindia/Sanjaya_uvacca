import { z } from 'zod';

export const ConceptNodeSchema = z.object({
    id: z.string(),
    title: z.string(),
    objective: z.string(),
    prerequisites: z.array(z.string()).describe("IDs of concepts that must be mastered first"),
    depth_level: z.number().min(1).max(5),
    estimated_time_min: z.number().describe("Estimated minutes to master this concept")
});

export const ModuleNodeSchema = z.object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    concept_ids: z.array(z.string()) // Ordered list for UI, but graph drives logic
});

export const SyllabusSchema = z.object({
    topic: z.string(),
    modules: z.array(ModuleNodeSchema),
    concepts: z.array(ConceptNodeSchema)
});

export type ConceptNode = z.infer<typeof ConceptNodeSchema>;
export type ModuleNode = z.infer<typeof ModuleNodeSchema>;
export type Syllabus = z.infer<typeof SyllabusSchema>;
