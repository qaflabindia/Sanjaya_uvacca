'use server';

import { Vault } from '@/lib/vault';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export async function saveApiKeyAction(formData: FormData) {
    const key = formData.get('apiKey') as string;

    if (!key || key.trim() === '') {
        throw new Error("API Key is required");
    }

    if (!key.startsWith('sk-')) {
        throw new Error("Invalid API key format. OpenAI keys start with 'sk-'");
    }

    try {
        console.log('[Vault] Attempting to save API key...');
        Vault.setOpenAIKey(key);
        console.log('[Vault] API key saved successfully');

        // Verify it was saved by trying to read it back
        const retrieved = Vault.getOpenAIKey();
        if (retrieved !== key) {
            throw new Error("Verification failed: Retrieved key doesn't match saved key");
        }
        console.log('[Vault] Verification successful');

    } catch (e) {
        console.error('[Vault] Error saving key:', e);
        throw e; // Re-throw to show error to user
    }

    revalidatePath('/');
    revalidatePath('/settings');
    redirect('/?configured=true');
}

export async function checkVaultStatusAction() {
    try {
        return Vault.isConfigured();
    } catch (e) {
        console.error('[Vault] Error checking status:', e);
        return false;
    }
}

export async function testVaultAction() {
    try {
        const key = Vault.getOpenAIKey();
        return {
            configured: true,
            keyPrefix: key.substring(0, 7) + '...',
            keyLength: key.length
        };
    } catch (e: any) {
        return {
            configured: false,
            error: e.message
        };
    }
}
