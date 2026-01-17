'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSessionStateAction, sendEventAction } from '@/app/actions';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Send, CheckCircle } from 'lucide-react';
import SyllabusSidebar from './SyllabusSidebar';

export default function SessionController({ sessionId, initialState }: { sessionId: string, initialState: any }) {
    const [state, setState] = useState<any>(initialState);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [debugModalOpen, setDebugModalOpen] = useState(false);

    const refresh = useCallback(async () => {
        const s = await getSessionStateAction(sessionId);
        setState(s);
    }, [sessionId]);

    useEffect(() => {
        refresh();
        const timer = setInterval(refresh, 2000);
        return () => clearInterval(timer);
    }, [refresh]);

    // Save session ID for resume capability
    useEffect(() => {
        if (sessionId) {
            localStorage.setItem('sanjaya_last_session', sessionId);
        }
    }, [sessionId]);

    async function handleSend(type: string, payload?: any) {
        setLoading(true);
        try {
            await sendEventAction(sessionId, { type, ...payload });
            await refresh();
        } finally {
            setLoading(false);
        }
    }

    if (!state) return <div className="p-12 text-center">Loading Session...</div>;

    const current = state.value || {};
    const stateKey = typeof current === 'string' ? current : (Object.keys(current)[0] || 'init');
    const subValue = typeof current === 'object' ? current[stateKey] : null;

    // Recursive subState detection for deeper hierarchies
    const getSubState = (val: any): string | null => {
        if (typeof val === 'string') return val;
        if (val && typeof val === 'object') return getSubState(Object.values(val)[0]);
        return null;
    };
    const subState = getSubState(subValue);

    return (
        <div className="flex h-screen w-screen bg-[hsl(var(--color-background))] text-[hsl(var(--color-text-main))] overflow-hidden">

            {/* Sidebar */}
            <SyllabusSidebar
                syllabus={state.context.syllabus || null}
                currentConceptId={state.context.currentConceptId}
                topic={state.context.topic}
                onSelectConcept={(id) => handleSend('Start.Concept', { conceptId: id })}
            />

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col items-center p-4 overflow-y-auto relative scrollbar-thin">

                {/* Header within Main Area */}
                <header className="w-full max-w-4xl flex justify-between items-center mb-8 p-4 glass-panel rounded-lg sticky top-0 z-20 backdrop-blur-md border border-white/5">
                    <div className="flex items-center gap-4">
                        <h1 className="font-bold text-xl text-[hsl(var(--color-primary))]">Sanjaya Uvacca</h1>
                        <button
                            onClick={() => setDebugModalOpen(true)}
                            className="text-[10px] uppercase tracking-widest bg-white/10 hover:bg-white/20 px-2 py-1 rounded transition-colors"
                        >
                            Inspect AI
                        </button>
                        <button
                            onClick={() => {
                                window.location.href = '/';
                            }}
                            className="text-[10px] uppercase tracking-widest bg-red-500/10 hover:bg-red-500/20 text-red-400 px-2 py-1 rounded transition-colors border border-red-500/20"
                        >
                            Menu
                        </button>
                    </div>
                    <div className="text-sm font-mono text-[hsl(var(--color-text-muted))]">
                        {stateKey === 'learning_loop' ? (subState || '...') : (stateKey === 'syllabus_drafting' ? 'Drafting...' : stateKey)}
                    </div>
                </header>

                <div className="w-full max-w-4xl pb-20">
                    <AnimatePresence mode='wait'>

                        {/* INIT STATE */}
                        {stateKey === 'init' && (
                            <motion.div
                                key="init"
                                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                                className="glass-panel p-12 rounded-xl flex flex-col gap-6 text-center mt-20"
                            >
                                <h2 className="text-3xl font-bold">What would you like to master today?</h2>
                                <p className="text-lg opacity-70">I will decompose it into an exhaustive, recursive syllabus for you.</p>
                                <div className="flex gap-2 max-w-lg mx-auto w-full">
                                    <input
                                        value={input}
                                        onChange={e => setInput(e.target.value)}
                                        className="flex-1 p-4 rounded-md border border-[hsl(var(--color-border))] bg-white/50 text-black text-lg"
                                        placeholder="e.g. Bayesian Statistics, React Internals..."
                                        onKeyDown={e => e.key === 'Enter' && handleSend('TOPIC.CONFIRM', { topic: input })}
                                    />
                                    <button
                                        onClick={() => handleSend('TOPIC.CONFIRM', { topic: input })}
                                        disabled={loading || !input}
                                        className="btn-primary flex items-center gap-2 px-6 text-lg"
                                    >
                                        {loading ? <Loader2 className="animate-spin" /> : <Send size={20} />}
                                        Begin
                                    </button>
                                </div>
                            </motion.div>
                        )}

                        {/* DRAFTING */}
                        {stateKey === 'syllabus_drafting' && (
                            <motion.div
                                key="drafting"
                                className="text-center p-20"
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                            >
                                <Loader2 className="animate-spin w-16 h-16 mx-auto text-[hsl(var(--color-primary))]" />
                                <h3 className="text-2xl font-bold mt-6">Consulting the Curriculum Architect...</h3>
                                <p className="mt-2 opacity-60">Decomposing "{state.context.topic}" into atomic concepts...</p>
                            </motion.div>
                        )}

                        {/* SYLLABUS ERROR */}
                        {stateKey === 'syllabus_error' && (
                            <motion.div
                                key="error"
                                className="bg-red-500/10 border border-red-500/20 text-red-500 p-8 rounded-xl text-center"
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                            >
                                <h2 className="text-xl font-bold mb-2">Syllabus Generation Failed</h2>
                                <p className="mb-6 opacity-80">
                                    {state.context.error?.message || "An unexpected error occurred."}
                                </p>
                                <button
                                    className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg"
                                    onClick={() => window.location.reload()}
                                >
                                    Try Again
                                </button>
                            </motion.div>
                        )}

                        {/* SYLLABUS REVIEW / READY - Just show instruction to use Sidebar */}
                        {stateKey === 'syllabus_review' && (
                            <motion.div key="review" className="glass-panel p-8 rounded-xl text-center">
                                <CheckCircle className="w-16 h-16 mx-auto text-green-500 mb-4" />
                                <h2 className="text-2xl font-bold mb-2">Syllabus Generated!</h2>
                                <p className="text-lg opacity-80 mb-8">
                                    Your exhaustive layout for <strong>{state.context.syllabus?.topic}</strong> is ready in the sidebar.
                                </p>
                                <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg inline-block">
                                    👈 <strong>Select any concept</strong> from the sidebar to begin your first lesson.
                                </div>
                                {/* Auto-approve if user clicks? Or we can have a button to 'Start First Concept' */}
                                <div className="mt-8">
                                    <button
                                        className="btn-primary"
                                        onClick={() => {
                                            // Explicitly approve to move to learning loop, then auto-select first concept?
                                            // For now, let sidebar drive navigation. 
                                            // But machine expects 'SYLLABUS.APPROVE'. 
                                            // I will send approve, then select first.
                                            handleSend('SYLLABUS.APPROVE');
                                        }}
                                    >
                                        Let's Start
                                    </button>
                                </div>
                            </motion.div>
                        )}

                        {/* LEARNING LOOP */}
                        {stateKey === 'learning_loop' && (
                            <motion.div key="learning" className="flex flex-col gap-4 w-full">

                                {subState === 'concept_selection' && (
                                    <div className="text-center p-12 opacity-50">
                                        Select a concept from the sidebar to continue learning.
                                    </div>
                                )}

                                {/* Lesson Delivery */}
                                {subState === 'lesson_delivery' && (
                                    <div className="text-center p-12">
                                        <Loader2 className="animate-spin w-12 h-12 mx-auto" />
                                        <p className="mt-4">Preparing Lesson based on Socratic Principles...</p>
                                    </div>
                                )}

                                {subState === 'lesson_error' && (
                                    <div className="glass-panel p-8 text-center border border-red-500/30 bg-red-500/5">
                                        <div className="text-red-400 font-bold text-xl mb-4">Lesson Generation Failed</div>
                                        <p className="opacity-60 mb-6">We encountered an issue preparing this lesson.</p>
                                        <button
                                            className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                                            onClick={() => handleSend('Start.Concept', { conceptId: state.context.currentConceptId })}
                                        >
                                            Retry Lesson
                                        </button>
                                    </div>
                                )}

                                {/* Exercise / Lesson View */}
                                {(subState === 'awaiting_exercise' || subState === 'grading' || subState === 'gate' || subState === 'reteach' || subState === 'generating_solution') && (
                                    <div className="glass-panel p-8 flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                        <div className="prose prose-invert max-w-none">
                                            <h1 className="text-3xl font-bold text-[hsl(var(--color-primary))] mb-2">{state.context.currentPacket?.title}</h1>

                                            <div className="my-6 space-y-6">
                                                <div className="bg-blue-500/5 p-6 rounded-lg border-l-4 border-blue-500">
                                                    <h3 className="text-blue-400 font-bold uppercase text-xs tracking-wider mb-2">Analogical View</h3>
                                                    <p className="text-lg leading-relaxed">{state.context.currentPacket?.explanation?.metaphor_view}</p>
                                                </div>

                                                <div className="bg-white/5 p-6 rounded-lg border-l-4 border-white/20">
                                                    <h3 className="text-gray-400 font-bold uppercase text-xs tracking-wider mb-2">Formal Definition</h3>
                                                    <p className="text-gray-300 font-mono text-sm">{state.context.currentPacket?.explanation?.formal_view}</p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="border-t border-white/10 pt-6">
                                            <h3 className="font-bold mb-4 flex items-center gap-2">
                                                <span>Micro-Exercise</span>
                                                <span className="text-xs bg-white/10 px-2 py-1 rounded font-normal">Apply your knowledge</span>
                                            </h3>
                                            <div className="bg-black/30 p-4 rounded-lg font-mono text-sm mb-4 border border-white/5">
                                                {state.context.currentPacket?.micro_exercise?.prompt}
                                            </div>

                                            {(subState === 'awaiting_exercise' || subState === 'reteach' || subState === 'generating_solution' || subState === 'grading') && (
                                                <div className="flex flex-col gap-4">
                                                    <textarea
                                                        className="w-full p-4 rounded-lg border border-[hsl(var(--color-border))] bg-black/50 focus:ring-2 ring-[hsl(var(--color-primary))] outline-none min-h-[120px]"
                                                        placeholder="Type your answer here..."
                                                        rows={4}
                                                        value={input}
                                                        onChange={e => setInput(e.target.value)}
                                                    />

                                                    {state.context.solutionVisible && (
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-lg space-y-4"
                                                        >
                                                            <div className="flex justify-between items-start">
                                                                <h4 className="text-amber-400 font-bold text-xs uppercase">AI Solution & Decomposition</h4>
                                                                <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded uppercase tracking-tighter">Sanjaya Insight</span>
                                                            </div>

                                                            {state.context.lastSolution ? (
                                                                <div className="space-y-4">
                                                                    <div className="bg-black/40 p-3 rounded border border-amber-500/20">
                                                                        <h5 className="text-[10px] text-amber-500/70 uppercase mb-2">Ideal Result</h5>
                                                                        <p className="text-sm font-mono whitespace-pre-wrap text-blue-100">{state.context.lastSolution.ideal_result}</p>
                                                                    </div>
                                                                    <div>
                                                                        <h5 className="text-[10px] text-amber-500/70 uppercase mb-2">Step-by-Step Reasoning</h5>
                                                                        <ul className="text-sm space-y-2 list-decimal list-inside opacity-80 pl-2">
                                                                            {state.context.lastSolution.step_by_step.map((step: string, i: number) => (
                                                                                <li key={i} className="leading-relaxed">{step}</li>
                                                                            ))}
                                                                        </ul>
                                                                    </div>
                                                                    <div className="italic text-xs opacity-70 border-t border-white/10 pt-4 text-amber-200/80">
                                                                        {state.context.lastSolution.sanjaya_insight}
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <p className="text-sm font-mono whitespace-pre-wrap opacity-70">
                                                                    {state.context.currentPacket?.micro_exercise?.ideal_solution || "Synthesizing detailed solution..."}
                                                                </p>
                                                            )}
                                                        </motion.div>
                                                    )}

                                                    <div className="flex justify-between items-center gap-2">
                                                        <div className="flex gap-2">
                                                            <button
                                                                className="px-4 py-2 text-sm bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
                                                                onClick={() => {
                                                                    handleSend('EXERCISE.SKIP');
                                                                    setInput('');
                                                                }}
                                                                disabled={loading}
                                                            >
                                                                Skip
                                                            </button>
                                                            {!state.context.solutionVisible && (
                                                                <button
                                                                    className="px-4 py-2 text-sm bg-white/5 hover:bg-white/10 rounded-lg transition-colors border border-white/10 flex items-center gap-2"
                                                                    onClick={() => handleSend('EXERCISE.SHOW_SOLUTION')}
                                                                    disabled={loading}
                                                                >
                                                                    {subState === 'generating_solution' ? <Loader2 size={14} className="animate-spin" /> : null}
                                                                    {subState === 'generating_solution' ? 'Generating...' : 'Show Solution'}
                                                                </button>
                                                            )}
                                                        </div>
                                                        <button
                                                            className="btn-primary px-8 py-3"
                                                            onClick={() => {
                                                                handleSend('EXERCISE.SUBMIT', { answer: input });
                                                                setInput('');
                                                            }}
                                                            disabled={!input || loading || subState === 'generating_solution' || subState === 'grading'}
                                                        >
                                                            {subState === 'grading' ? <Loader2 className="animate-spin" /> : 'Submit Answer'}
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            {subState === 'gate' && (
                                                <div className="flex flex-col items-center gap-6 p-10 bg-gradient-to-br from-green-500/20 to-emerald-500/5 border border-green-500/30 rounded-2xl shadow-xl animate-in zoom-in-95 duration-300">
                                                    <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center text-green-400 mb-2">
                                                        <CheckCircle size={32} />
                                                    </div>
                                                    <div className="text-center space-y-2">
                                                        <h3 className="text-2xl font-bold text-white">Concept Mastered</h3>
                                                        <p className="text-gray-400 max-w-sm mx-auto leading-relaxed">
                                                            {state.context.currentPacket?.proceed_gate_prompt || "You've successfully addressed this concept. Ready for the next one?"}
                                                        </p>
                                                    </div>
                                                    <div className="flex flex-col sm:flex-row gap-4 w-full justify-center pt-4">
                                                        <button
                                                            className="btn-primary px-10 py-4 text-lg"
                                                            onClick={() => handleSend('GATE.PROCEED')}
                                                            disabled={loading}
                                                        >
                                                            {loading ? <Loader2 className="animate-spin" /> : 'Proceed to Next Concept'}
                                                        </button>
                                                        <button
                                                            className="px-8 py-4 bg-white/5 hover:bg-white/10 rounded-xl transition-colors border border-white/10 text-sm font-medium"
                                                            onClick={() => handleSend('GATE.NOT_YET')}
                                                            disabled={loading}
                                                        >
                                                            I need more practice
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}

                    </AnimatePresence>
                </div>

                {/* Debug Modal Overlay */}
                <AnimatePresence>
                    {debugModalOpen && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
                            onClick={() => setDebugModalOpen(false)}
                        >
                            <motion.div
                                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                                animate={{ scale: 1, opacity: 1, y: 0 }}
                                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                                className="bg-[#0f1115] border border-white/10 w-full max-w-5xl max-h-[85vh] rounded-2xl overflow-hidden flex flex-col shadow-2xl"
                                onClick={e => e.stopPropagation()}
                            >
                                <div className="p-5 border-b border-white/10 flex justify-between items-center bg-white/5">
                                    <div className="flex items-center gap-3">
                                        <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse" />
                                        <h2 className="font-bold text-lg">LLM Exchange Log</h2>
                                    </div>
                                    <button
                                        onClick={() => setDebugModalOpen(false)}
                                        className="bg-white/10 hover:bg-white/20 px-4 py-1.5 rounded-lg text-sm transition-colors"
                                    >
                                        Close
                                    </button>
                                </div>
                                <div className="flex-1 overflow-y-auto p-8 space-y-10 scrollbar-thin">
                                    {state.context.lastDebug ? (
                                        <>
                                            <section>
                                                <div className="flex items-center gap-2 mb-3">
                                                    <h3 className="text-blue-400 font-bold uppercase text-[10px] tracking-widest bg-blue-400/10 px-2 py-0.5 rounded">System Persona & Phase</h3>
                                                    <span className="text-[10px] opacity-40 font-mono">{state.context.lastDebug.timestamp}</span>
                                                </div>
                                                <pre className="bg-black/60 p-6 rounded-xl border border-white/5 whitespace-pre-wrap font-mono text-xs leading-relaxed text-gray-300">
                                                    {state.context.lastDebug.system}
                                                </pre>
                                            </section>

                                            <section>
                                                <h3 className="text-purple-400 font-bold uppercase text-[10px] tracking-widest bg-purple-400/10 px-2 py-0.5 rounded mb-3 w-fit">Specific Instruction (User)</h3>
                                                <pre className="bg-black/60 p-6 rounded-xl border border-white/5 whitespace-pre-wrap font-mono text-xs leading-relaxed text-gray-300">
                                                    {state.context.lastDebug.user}
                                                </pre>
                                            </section>

                                            {state.context.lastDebug.context && (
                                                <section>
                                                    <h3 className="text-green-400 font-bold uppercase text-[10px] tracking-widest bg-green-400/10 px-2 py-0.5 rounded mb-3 w-fit">Injected Context (JSON)</h3>
                                                    <pre className="bg-black/60 p-6 rounded-xl border border-white/5 whitespace-pre-wrap font-mono text-[10px] leading-relaxed text-gray-400">
                                                        {state.context.lastDebug.context}
                                                    </pre>
                                                </section>
                                            )}

                                            <section>
                                                <h3 className="text-amber-400 font-bold uppercase text-[10px] tracking-widest bg-amber-400/10 px-2 py-0.5 rounded mb-3 w-fit">Provider Raw Output</h3>
                                                <pre className="bg-black/60 p-6 rounded-xl border border-white/10 whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-blue-100 shadow-inner">
                                                    {JSON.stringify(state.context.lastDebug.response, null, 2)}
                                                </pre>
                                            </section>
                                        </>
                                    ) : (
                                        <div className="text-center py-32 flex flex-col items-center gap-4">
                                            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center opacity-20">
                                                <Send size={32} />
                                            </div>
                                            <div className="opacity-40 italic">No LLM exchange recorded for the current state transition.</div>
                                            <p className="text-xs opacity-30 mt-2">LLM data is populated upon completion of Syllabus, Lesson, or Grading tasks.</p>
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>
        </div>
    );
}
