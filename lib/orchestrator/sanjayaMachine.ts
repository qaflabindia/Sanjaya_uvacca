import { setup, assign, fromPromise } from 'xstate';
import { Packet } from '../schemas/packets';
import { generateSyllabusForTopic } from '../domain/curriculum';
import { generateLessonForConcept } from '../domain/lesson';
import { gradeSubmission } from '../domain/grading';
import { generateSolutionForExercise } from '../domain/solution';
import { Syllabus } from '../schemas/curriculum';
import { SolutionPacket } from '../schemas/packets';

import { LLMDebugInfo } from '../ai/gateway';

// Context Definitions
export interface SanjayaContext {
    sessionId: string;
    topic: string | null;
    syllabus: Syllabus | null;
    currentConceptId: string | null;
    currentPacket: Packet | null;
    attempts: number;
    masteryScore: number;
    error?: any;
    lastDebug?: LLMDebugInfo | null;
    solutionVisible: boolean;
    lastSolution?: SolutionPacket | null;
}

// Event Definitions
export type SanjayaEvent =
    | { type: 'TOPIC.CONFIRM'; topic: string }
    | { type: 'SYLLABUS.APPROVE' }
    | { type: 'SYLLABUS.EDIT'; diff: any }
    | { type: 'Start.Concept'; conceptId: string }
    | { type: 'EXERCISE.SUBMIT'; answer: string }
    | { type: 'EXERCISE.SKIP' }
    | { type: 'EXERCISE.SHOW_SOLUTION' }
    | { type: 'GATE.PROCEED' }
    | { type: 'GATE.NOT_YET' };

export const sanjayaMachine = setup({
    types: {
        context: {} as SanjayaContext,
        events: {} as SanjayaEvent,
    },
    actions: {
        resetAttempts: assign({ attempts: 0, solutionVisible: false, lastSolution: null }),
        incrementAttempts: assign({ attempts: ({ context }) => context.attempts + 1 }),
        showSolution: assign({ solutionVisible: true }),
        setPacket: assign({
            currentPacket: ({ event }) => (event as any).output.data,
            lastDebug: ({ event }) => (event as any).output.debug,
            solutionVisible: false,
            lastSolution: null
        }),
    },
    actors: {
        generateSyllabus: fromPromise(async ({ input }: { input: { topic: string } }) => {
            if (!input?.topic) throw new Error("Topic missing from input");
            return generateSyllabusForTopic(input.topic);
        }),
        generateLesson: fromPromise(async ({ input }: { input: { conceptId: string; syllabus: Syllabus } }) => {
            const concept = input.syllabus.concepts.find(c => c.id === input.conceptId);
            if (!concept) throw new Error(`Concept ${input.conceptId} not found`);
            return generateLessonForConcept(concept, input.syllabus.topic);
        }),
        gradeSubmission: fromPromise(async ({ input }: { input: { exercise: any; answer: string; topic: string } }) => {
            return gradeSubmission(input.exercise, input.answer, input.topic);
        }),
        generateSolution: fromPromise(async ({ input }: { input: { exercisePrompt: string; topic: string; conceptTitle?: string; metaphor?: string } }) => {
            return generateSolutionForExercise(input.exercisePrompt, input.topic, input.conceptTitle, input.metaphor);
        })
    }
}).createMachine({
    id: 'sanjaya',
    initial: 'init',
    context: {
        sessionId: '',
        topic: null,
        syllabus: null,
        currentConceptId: null,
        currentPacket: null,
        attempts: 0,
        masteryScore: 0,
        error: null,
        solutionVisible: false,
        lastSolution: null,
        lastDebug: null
    },
    states: {
        init: {
            on: {
                'TOPIC.CONFIRM': {
                    target: 'syllabus_drafting',
                    actions: assign({ topic: ({ event }) => event.topic, error: null })
                }
            }
        },
        syllabus_drafting: {
            invoke: {
                src: 'generateSyllabus',
                input: ({ context }) => ({ topic: context.topic! }),
                onDone: {
                    target: 'syllabus_review',
                    actions: assign({
                        syllabus: ({ event }) => (event.output as any).data,
                        lastDebug: ({ event }) => (event.output as any).debug
                    })
                },
                onError: {
                    target: 'syllabus_error',
                    actions: assign({ error: ({ event }) => event.error })
                }
            }
        },
        syllabus_review: {
            on: {
                'SYLLABUS.APPROVE': 'learning_loop',
                'SYLLABUS.EDIT': 'syllabus_drafting',
                'Start.Concept': {
                    target: 'learning_loop.lesson_delivery',
                    actions: [assign({ currentConceptId: ({ event }) => event.conceptId }), 'resetAttempts']
                }
            }
        },
        syllabus_error: {
            on: {
                'TOPIC.CONFIRM': { // Allow retrying
                    target: 'syllabus_drafting',
                    actions: assign({ topic: ({ event }) => event.topic, error: null })
                }
            }
        },
        learning_loop: {
            // Allow switching concept at any time from the Sidebar
            on: {
                'Start.Concept': {
                    target: '.lesson_delivery',
                    actions: [assign({ currentConceptId: ({ event }) => event.conceptId }), 'resetAttempts']
                }
            },
            initial: 'concept_selection',
            states: {
                concept_selection: {
                    // Logic to pick next concept from graph
                    // (Auto-selection logic can go here later)
                },
                lesson_delivery: {
                    invoke: {
                        src: 'generateLesson',
                        input: ({ context }) => ({
                            conceptId: context.currentConceptId!,
                            syllabus: context.syllabus!
                        }),
                        onDone: {
                            target: 'awaiting_exercise',
                            actions: ['setPacket']
                        },
                        onError: {
                            target: 'lesson_error',
                            actions: assign({ error: ({ event }) => event.error })
                        }
                    }
                },
                lesson_error: {
                    on: {
                        'Start.Concept': {
                            target: 'lesson_delivery',
                            actions: [assign({ currentConceptId: ({ event }) => event.conceptId }), 'resetAttempts']
                        }
                    }
                },
                awaiting_exercise: {
                    on: {
                        'EXERCISE.SUBMIT': 'grading',
                        'EXERCISE.SKIP': {
                            target: 'gate',
                            actions: 'resetAttempts'
                        },
                        'EXERCISE.SHOW_SOLUTION': 'generating_solution'
                    }
                },
                generating_solution: {
                    invoke: {
                        src: 'generateSolution',
                        input: ({ context }) => {
                            const packet = context.currentPacket;
                            if (!packet) throw new Error("No active packet");

                            let prompt = '';
                            let conceptTitle = '';
                            let metaphor = '';

                            if (packet.packet_type === 'lesson') {
                                prompt = packet.micro_exercise.prompt;
                                conceptTitle = packet.title;
                                metaphor = packet.explanation.metaphor_view;
                            } else if (packet.packet_type === 'reteach') {
                                prompt = packet.micro_check.prompt;
                                conceptTitle = "Reteach: " + packet.concept_id;
                                metaphor = packet.alternate_explanation.new_metaphor_view;
                            } else if (packet.packet_type === 'review') {
                                prompt = packet.synthesis_task.prompt;
                                conceptTitle = "Review: " + packet.module_id;
                            }

                            return {
                                exercisePrompt: prompt,
                                topic: context.topic!,
                                conceptTitle,
                                metaphor
                            };
                        },
                        onDone: {
                            target: 'awaiting_exercise',
                            actions: assign({
                                lastSolution: ({ event }) => (event.output as any).data,
                                lastDebug: ({ event }) => (event.output as any).debug,
                                solutionVisible: true
                            })
                        },
                        onError: {
                            target: 'awaiting_exercise',
                            actions: assign({ error: ({ event }) => event.error })
                        }
                    }
                },
                grading: {
                    invoke: {
                        src: 'gradeSubmission',
                        input: ({ context, event }) => {
                            const packet = context.currentPacket;
                            // Event cast safety
                            const ans = (event as any).answer || "";
                            return {
                                exercise: (packet as any).micro_exercise || (packet as any).micro_check || (packet as any).synthesis_task,
                                answer: ans,
                                topic: context.topic!
                            };
                        },
                        onDone: [
                            {
                                guard: ({ event }) => (event.output as any).data.passed,
                                target: 'gate',
                                actions: assign({
                                    lastDebug: ({ event }) => (event.output as any).debug
                                })
                            },
                            {
                                target: 'reteach',
                                actions: assign({
                                    lastDebug: ({ event }) => (event.output as any).debug
                                })
                            }
                        ]
                    }
                },
                gate: {
                    on: {
                        'GATE.PROCEED': [
                            {
                                guard: ({ context }) => {
                                    if (!context.syllabus || !context.currentConceptId) return false;
                                    const index = context.syllabus.concepts.findIndex(c => c.id === context.currentConceptId);
                                    return index >= 0 && index < context.syllabus.concepts.length - 1;
                                },
                                target: 'lesson_delivery',
                                actions: [
                                    assign({
                                        currentConceptId: ({ context }) => {
                                            const index = context.syllabus!.concepts.findIndex(c => c.id === context.currentConceptId);
                                            return context.syllabus!.concepts[index + 1].id;
                                        }
                                    }),
                                    'resetAttempts'
                                ]
                            },
                            {
                                target: '#sanjaya.syllabus_review' // Use ID to target top-level sibling
                            }
                        ],
                        'GATE.NOT_YET': 'reteach'
                    }
                },
                reteach: {
                    entry: 'incrementAttempts',
                    always: { target: 'awaiting_exercise' }
                }
            }
        }
    }
});
