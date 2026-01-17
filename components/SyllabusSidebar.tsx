'use client';

import { Syllabus } from '@/lib/schemas/curriculum';
import { motion } from 'framer-motion';
import { BookOpen, CheckCircle, Circle, Layers } from 'lucide-react';

interface SyllabusSidebarProps {
    syllabus: Syllabus | null;
    currentConceptId: string | null;
    onSelectConcept: (conceptId: string) => void;
    topic: string | null;
}

export default function SyllabusSidebar({ syllabus, currentConceptId, onSelectConcept, topic }: SyllabusSidebarProps) {
    if (!syllabus) {
        return (
            <div className="w-64 h-screen bg-[#171717] border-r border-[#333] p-4 text-gray-400 text-sm flex flex-col gap-2">
                <div className="flex items-center gap-2 font-bold mb-4">
                    <Layers size={20} />
                    <span>Sanjaya Uvacca</span>
                </div>
                {topic ? (
                    <div className="animate-pulse">Generating Syllabus...</div>
                ) : (
                    <div className="opacity-50">Select a topic to begin.</div>
                )}
            </div>
        );
    }

    return (
        <div className="w-80 h-screen bg-[#171717] border-r border-[#333] flex flex-col text-[#eee]">
            {/* Header */}
            <div className="p-4 border-b border-[#333]">
                <h2 className="font-bold truncate" title={syllabus.topic}>{syllabus.topic}</h2>
                <div className="text-xs text-gray-500 mt-1">{syllabus.modules.length} Modules • {syllabus.concepts.length} Concepts</div>
            </div>

            {/* Scrollable List */}
            <div className="flex-1 overflow-y-auto p-2 scrollbar-thin">
                {syllabus.modules.map((module) => (
                    <div key={module.id} className="mb-4">
                        <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 px-2 sticky top-0 bg-[#171717] z-10 py-1">
                            {module.title}
                        </div>
                        <div className="flex flex-col gap-1">
                            {module.concept_ids.map(cId => {
                                const concept = syllabus.concepts.find(c => c.id === cId);
                                if (!concept) return null;

                                const isActive = currentConceptId === cId;

                                return (
                                    <button
                                        key={cId}
                                        onClick={() => onSelectConcept(cId)}
                                        className={`
                                            flex items-start gap-2 px-3 py-2 text-sm text-left rounded-md transition-colors w-full
                                            ${isActive ? 'bg-[hsl(var(--color-primary))] text-black font-medium' : 'hover:bg-white/5 text-gray-300'}
                                        `}
                                    >
                                        <div className="mt-1 shrink-0">
                                            {isActive ? <BookOpen size={14} /> : <Circle size={12} />}
                                        </div>
                                        <span className="leading-tight">{concept.title}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

            <div className="p-4 border-t border-[#333] text-xs text-gray-500 text-center">
                Reviewing: {currentConceptId || "None"}
            </div>
        </div>
    );
}
