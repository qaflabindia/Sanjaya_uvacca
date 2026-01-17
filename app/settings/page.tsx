'use client';

import { saveApiKeyAction, testVaultAction } from './actions';
import { useState, useEffect } from 'react';
import { Lock, Save, Loader2, Shield, Key, AlertCircle, CheckCircle2, TestTube } from 'lucide-react';
import Link from 'next/link';

export default function SettingsPage() {
    const [loading, setLoading] = useState(false);
    const [showKey, setShowKey] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [testResult, setTestResult] = useState<any>(null);

    useEffect(() => {
        // Test vault on load
        testVaultAction().then(setTestResult);
    }, []);

    async function handleSubmit(formData: FormData) {
        setLoading(true);
        setError(null);

        try {
            await saveApiKeyAction(formData);
            // Redirect happens in the action
        } catch (e: any) {
            setError(e.message || 'Failed to save key');
            setLoading(false);
        }
    }

    async function handleTest() {
        const result = await testVaultAction();
        setTestResult(result);
    }

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, hsl(var(--color-background)) 0%, hsl(220 20% 95%) 100%)' }}>

            {/* Header with branding */}
            <div className="w-full max-w-2xl mb-8 text-center">
                <div className="inline-flex items-center gap-3 mb-4">
                    <Shield size={32} className="text-[hsl(var(--color-primary))]" />
                    <h1 className="text-3xl font-bold" style={{
                        background: 'linear-gradient(135deg, hsl(var(--color-primary)) 0%, hsl(var(--color-accent-success)) 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent'
                    }}>
                        Secure Vault
                    </h1>
                </div>
                <p className="text-sm text-[hsl(var(--color-text-muted))]">
                    Military-grade encryption for your API credentials
                </p>
            </div>

            {/* Vault Status */}
            {testResult && (
                <div className={`max-w-2xl w-full mb-4 p-4 rounded-lg border ${testResult.configured
                        ? 'bg-green-50 border-green-200'
                        : 'bg-yellow-50 border-yellow-200'
                    }`}>
                    <div className="flex items-center gap-2 text-sm">
                        {testResult.configured ? (
                            <>
                                <CheckCircle2 size={16} className="text-green-600" />
                                <span className="text-green-900">
                                    <strong>Vault Configured:</strong> Key stored ({testResult.keyPrefix}, {testResult.keyLength} chars)
                                </span>
                            </>
                        ) : (
                            <>
                                <AlertCircle size={16} className="text-yellow-600" />
                                <span className="text-yellow-900">
                                    <strong>Vault Empty:</strong> {testResult.error || 'No API key configured'}
                                </span>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Main vault card */}
            <div className="glass-panel p-8 rounded-2xl max-w-2xl w-full shadow-lg">

                {/* Error Display */}
                {error && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex gap-3">
                        <AlertCircle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
                        <div className="text-sm text-red-900">
                            <strong className="block mb-1">Error</strong>
                            {error}
                        </div>
                    </div>
                )}

                {/* Security info banner */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 flex gap-3">
                    <Lock size={20} className="text-blue-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-blue-900">
                        <strong className="block mb-1">AES-256-GCM Encryption</strong>
                        Your API key will be encrypted with a randomly generated 32-byte master key and stored locally.
                        It is <strong>never</strong> transmitted to any third party except OpenAI when you use the application.
                    </div>
                </div>

                {/* Form */}
                <form action={handleSubmit} className="space-y-6">

                    {/* API Key Input */}
                    <div>
                        <label className="flex items-center gap-2 text-sm font-semibold mb-2 text-[hsl(var(--color-text-main))]">
                            <Key size={16} />
                            OpenAI API Key
                        </label>
                        <div className="relative">
                            <input
                                name="apiKey"
                                type={showKey ? "text" : "password"}
                                placeholder="sk-proj-..."
                                required
                                className="w-full p-4 pr-12 rounded-lg border-2 border-[hsl(var(--color-border))] bg-white/80 font-mono text-sm focus:border-[hsl(var(--color-primary))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--color-primary))]/20 transition-all"
                            />
                            <button
                                type="button"
                                onClick={() => setShowKey(!showKey)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[hsl(var(--color-text-muted))] hover:text-[hsl(var(--color-text-main))] transition-colors"
                            >
                                {showKey ? (
                                    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                        <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                    </svg>
                                ) : (
                                    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                )}
                            </button>
                        </div>
                        <p className="text-xs text-[hsl(var(--color-text-muted))] mt-2 flex items-center gap-1">
                            <AlertCircle size={12} />
                            Get your API key from <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="underline hover:text-[hsl(var(--color-primary))]">platform.openai.com/api-keys</a>
                        </p>
                    </div>

                    {/* Security features list */}
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <h3 className="text-sm font-semibold text-green-900 mb-3 flex items-center gap-2">
                            <CheckCircle2 size={16} />
                            Security Features
                        </h3>
                        <ul className="space-y-2 text-xs text-green-800">
                            <li className="flex items-start gap-2">
                                <span className="text-green-600 mt-0.5">✓</span>
                                <span><strong>AES-256-GCM:</strong> NIST-approved authenticated encryption</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-green-600 mt-0.5">✓</span>
                                <span><strong>Auto-generated master key:</strong> 32 random bytes stored in <code className="bg-green-100 px-1 rounded">master.key</code></span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-green-600 mt-0.5">✓</span>
                                <span><strong>Tamper detection:</strong> GCM authentication tags prevent silent corruption</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-green-600 mt-0.5">✓</span>
                                <span><strong>Gitignored:</strong> Secrets never committed to version control</span>
                            </li>
                        </ul>
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-3">
                        <button
                            type="submit"
                            disabled={loading}
                            className="btn-primary flex-1 flex justify-center items-center gap-3 py-4 text-base font-semibold shadow-lg hover:shadow-xl transition-all"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="animate-spin" size={20} />
                                    Encrypting...
                                </>
                            ) : (
                                <>
                                    <Save size={20} />
                                    Encrypt & Save to Vault
                                </>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={handleTest}
                            className="px-6 py-4 rounded-lg border-2 border-[hsl(var(--color-border))] hover:border-[hsl(var(--color-primary))] transition-all flex items-center gap-2"
                            title="Test Vault"
                        >
                            <TestTube size={20} />
                        </button>
                    </div>
                </form>

                {/* Footer links */}
                <div className="mt-6 pt-6 border-t border-[hsl(var(--color-border))] flex justify-between items-center text-sm">
                    <Link href="/" className="text-[hsl(var(--color-text-muted))] hover:text-[hsl(var(--color-primary))] transition-colors flex items-center gap-1">
                        ← Return Home
                    </Link>
                    <span className="text-xs text-[hsl(var(--color-text-muted))]">
                        Files: <code className="bg-black/5 px-2 py-0.5 rounded font-mono text-xs">master.key</code> + <code className="bg-black/5 px-2 py-0.5 rounded font-mono text-xs">secrets.enc</code>
                    </span>
                </div>
            </div>
        </div>
    );
}
