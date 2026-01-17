'use client';

import { initializeSessionAction } from './actions';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { Loader2, Plus, Menu, Settings, User, MessageSquare, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

import { motion } from 'framer-motion';

export default function Home() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [lastSessionId, setLastSessionId] = useState<string | null>(null);
    const [sessions, setSessions] = useState<any[]>([]);
    const [contextMenu, setContextMenu] = useState<{ x: number, y: number, sessionId: string } | null>(null);

    const fetchSessions = useCallback(async () => {
        const list = await import('./actions').then(m => m.getSessionsAction());
        setSessions(list);
    }, []);

    useEffect(() => {
        const last = localStorage.getItem('sanjaya_last_session');
        if (last) setLastSessionId(last);
        fetchSessions();
    }, [fetchSessions]);

    useEffect(() => {
        const handleClick = () => setContextMenu(null);
        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, []);

    function resume(id?: string) {
        const targetId = id || lastSessionId;
        if (targetId) router.push(`/session/${targetId}`);
    }

    async function start() {
        setLoading(true);
        const id = await initializeSessionAction();
        router.push(`/session/${id}`);
    }

    async function handleDeleteSession(e: React.MouseEvent, id: string) {
        e.preventDefault();
        e.stopPropagation();

        setContextMenu(null);

        const { deleteSessionAction } = await import('./actions');
        await deleteSessionAction(id);
        if (lastSessionId === id) {
            localStorage.removeItem('sanjaya_last_session');
            setLastSessionId(null);
        }
        await fetchSessions();
    }

    return (
        <div className="flex h-screen bg-[#212121] text-white">

            {/* Context Menu */}
            {contextMenu && (
                <div
                    className="fixed z-50 bg-[#2f2f2f] border border-white/10 rounded-lg shadow-xl py-1 min-w-[120px]"
                    style={{ top: contextMenu.y, left: contextMenu.x }}
                    onClick={e => e.stopPropagation()}
                >
                    <button
                        onClick={(e) => handleDeleteSession(e, contextMenu.sessionId)}
                        className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-white/5 transition-colors flex items-center gap-2"
                    >
                        <Trash2 size={14} />
                        Delete Session
                    </button>
                </div>
            )}

            {/* Sidebar */}
            <div className={`${sidebarOpen ? 'w-64' : 'w-0'} transition-all duration-300 bg-[#171717] border-r border-white/10 flex flex-col overflow-hidden`}>
                <div className="p-4 space-y-2">
                    <Button
                        onClick={start}
                        disabled={loading}
                        className="w-full justify-start bg-transparent border border-white/20 hover:bg-white/10 text-white"
                    >
                        {loading ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <Plus className="mr-2 h-4 w-4" />
                        )}
                        New Session
                    </Button>
                </div>

                <div className="flex-1 overflow-y-auto px-3 space-y-1">
                    <div className="text-xs text-white/40 px-3 py-2 uppercase tracking-wider font-bold">Recent Sessions</div>
                    {sessions.map(s => (
                        <button
                            key={s.id}
                            onClick={() => resume(s.id)}
                            onContextMenu={(e) => {
                                e.preventDefault();
                                setContextMenu({ x: e.clientX, y: e.clientY, sessionId: s.id });
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5 transition-colors group relative"
                        >
                            <div className="text-sm font-medium truncate text-white/80 group-hover:text-white">{s.topic}</div>
                            <div className="text-[10px] text-white/30 font-mono">{s.id}</div>
                        </button>
                    ))}
                    {sessions.length === 0 && (
                        <div className="text-xs text-white/20 px-3 py-4 italic">No sessions found</div>
                    )}
                </div>

                <div className="p-3 border-t border-white/10 space-y-1">
                    <Link href="/settings">
                        <Button variant="ghost" className="w-full justify-start text-white/70 hover:text-white hover:bg-white/10">
                            <Settings className="mr-2 h-4 w-4" />
                            Settings
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col">

                {/* Header */}
                <div className="h-14 border-b border-white/10 flex items-center px-4 justify-between">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        className="text-white/70 hover:text-white hover:bg-white/10"
                    >
                        <Menu className="h-5 w-5" />
                    </Button>

                    <div className="text-sm text-white/60">
                        Sanjaya Uvacca 5.2
                    </div>

                    <div className="w-10" /> {/* Spacer */}
                </div>

                {/* Center Content */}
                <div className="flex-1 flex items-center justify-center p-8">
                    <div className="max-w-2xl w-full text-center space-y-8">

                        {/* Logo/Icon */}
                        <div className="flex justify-center">
                            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-500 to-pink-500 flex items-center justify-center text-3xl">
                                🧠
                            </div>
                        </div>

                        {/* Resume Option */}
                        {lastSessionId && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-white/5 border border-white/10 rounded-lg p-6 max-w-sm mx-auto cursor-pointer hover:bg-white/10 transition-colors"
                                onClick={() => resume()}
                            >
                                <div className="text-sm text-white/50 mb-2 uppercase tracking-wide">Continue Learning</div>
                                <div className="text-xl font-bold text-[hsl(var(--color-primary))]">Resume Previous Session</div>
                                <div className="text-xs text-white/30 mt-2 font-mono">{lastSessionId}</div>
                            </motion.div>
                        )}

                        {/* CTA */}
                        <div className="space-y-4">
                            {!lastSessionId && (
                                <p className="text-white/60">Start a new journey of mastery.</p>
                            )}
                            <Button
                                onClick={start}
                                disabled={loading}
                                size="lg"
                                className="bg-white text-black hover:bg-white/90 font-medium"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                        Starting...
                                    </>
                                ) : (
                                    'Start New Session'
                                )}
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Bottom Input Area (placeholder) */}
                <div className="p-4 border-t border-white/10">
                    <div className="max-w-3xl mx-auto">
                        <div className="bg-[#2f2f2f] rounded-xl border border-white/10 p-4 flex items-center gap-3">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-white/60 hover:text-white hover:bg-white/10"
                            >
                                <Plus className="h-5 w-5" />
                            </Button>
                            <div className="flex-1 text-white/40 text-sm">
                                Ask anything...
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-white/60 hover:text-white hover:bg-white/10"
                            >
                                <MessageSquare className="h-5 w-5" />
                            </Button>
                        </div>
                        <div className="text-center text-xs text-white/30 mt-2">
                            Sanjaya can make mistakes. Check important info.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
