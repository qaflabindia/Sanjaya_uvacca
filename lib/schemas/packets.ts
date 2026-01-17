import { z } from 'zod';

// ==========================================
// Shared Atoms
// ==========================================

export const ProbeIntentSchema = z.enum([
    'assumption_check',
    'boundary_case',
    'causal_reasoning',
    'transfer_test',
    'definition_test'
]);

export const ExpectedShapeSchema = z.enum([
    'short_text',
    'bullets',
    'equation',
    'pseudo_code'
]);

export const ProbeSchema = z.object({
    question: z.string(),
    intent_tag: ProbeIntentSchema,
    expected_shape: ExpectedShapeSchema
});

export const ExerciseFormatSchema = z.enum([
    'bullets',
    'short_text',
    'equation',
    'pseudo_code',
    'code',
    'diagram_description'
]);

export const ExerciseConstraintsSchema = z.object({
    max_length_chars: z.number().int(),
    required_elements: z.array(z.string())
});

export const ExerciseSchema = z.object({
    prompt: z.string(),
    ideal_solution: z.string().nullable().describe("A brief, correct example or explanation"),
    expected_format: ExerciseFormatSchema,
    constraints: ExerciseConstraintsSchema,
    rubric_id: z.string(),
    grading_mode: z.enum(['auto_rubric', 'human_only'])
});

// ==========================================
// Packet Types
// ==========================================

export const LessonPacketSchema = z.object({
    packet_type: z.literal('lesson'),
    concept_id: z.string(),
    title: z.string(),
    learning_objective: z.string().describe("One sentence objective"),
    explanation: z.object({
        metaphor_view: z.string(),
        formal_view: z.string(),
        worked_example: z.string().nullable()
    }),
    socratic_probes: z.array(ProbeSchema).min(3).max(6),
    micro_exercise: ExerciseSchema,
    proceed_gate_prompt: z.string().describe("Exactly one sentence asking the user to proceed or practice")
});

export const DiagnosistypeSchema = z.enum([
    'vocabulary_gap',
    'missing_prerequisite',
    'misconception',
    'abstraction_jump',
    'other'
]);

export const ReteachPacketSchema = z.object({
    packet_type: z.literal('reteach'),
    concept_id: z.string(),
    diagnosis: DiagnosistypeSchema,
    alternate_explanation: z.object({
        new_metaphor_view: z.string(),
        different_formal_view: z.string(),
        guided_reconstruction: z.string().describe("Fill-in-the-blank style prompt")
    }),
    micro_check: ExerciseSchema
});

export const QuizItemSchema = z.object({
    type: z.enum(['mcq', 'short_answer']),
    question: z.string(),
    choices: z.array(z.string()).nullable().describe("Required if type is mcq"),
    correct_answer: z.string().nullable(),
    rubric_summary: z.string().nullable().describe("For short_answer")
});

export const ReviewPacketSchema = z.object({
    packet_type: z.literal('review'),
    module_id: z.string(),
    quiz_items: z.array(QuizItemSchema).min(3),
    synthesis_task: ExerciseSchema,
    pass_threshold: z.object({
        quiz_percent: z.number().min(0).max(1),
        rubric_min: z.number().min(0).max(1)
    })
});

export const SolutionPacketSchema = z.object({
    packet_type: z.literal('solution'),
    exercise_prompt: z.string(),
    ideal_result: z.string(),
    step_by_step: z.array(z.string()),
    sanjaya_insight: z.string().describe("A deep, recursive reflection on the concept")
});

// Union of all possible packets for the storage/engine
export const AnyPacketSchema = z.discriminatedUnion('packet_type', [
    LessonPacketSchema,
    ReteachPacketSchema,
    ReviewPacketSchema,
    SolutionPacketSchema
]);

export type LessonPacket = z.infer<typeof LessonPacketSchema>;
export type ReteachPacket = z.infer<typeof ReteachPacketSchema>;
export type ReviewPacket = z.infer<typeof ReviewPacketSchema>;
export type SolutionPacket = z.infer<typeof SolutionPacketSchema>;
export type Packet = z.infer<typeof AnyPacketSchema>;
