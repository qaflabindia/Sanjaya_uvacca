import 'server-only';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const VAULT_DIR = process.cwd();
const MASTER_KEY_PATH = path.join(VAULT_DIR, 'master.key');
const SECRETS_PATH = path.join(VAULT_DIR, 'secrets.enc');
const ALGORITHM = 'aes-256-gcm';

export class Vault {
    private static masterKey: Buffer | null = null;

    private static getMasterKey(): Buffer {
        if (this.masterKey) return this.masterKey;

        if (fs.existsSync(MASTER_KEY_PATH)) {
            const hex = fs.readFileSync(MASTER_KEY_PATH, 'utf-8').trim();
            this.masterKey = Buffer.from(hex, 'hex');
        } else {
            // Generate new master key
            this.masterKey = crypto.randomBytes(32);
            fs.writeFileSync(MASTER_KEY_PATH, this.masterKey.toString('hex'), { mode: 0o600 });
        }
        return this.masterKey;
    }

    static isConfigured(): boolean {
        return fs.existsSync(SECRETS_PATH) || !!process.env.OPENAI_API_KEY;
    }

    static setOpenAIKey(apiKey: string): void {
        const key = this.getMasterKey();
        const iv = crypto.randomBytes(12); // GCM standard IV size is 12 bytes (96 bits)
        const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

        let encrypted = cipher.update(apiKey, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        const authTag = cipher.getAuthTag().toString('hex');

        const payload = JSON.stringify({
            iv: iv.toString('hex'),
            data: encrypted,
            tag: authTag
        });

        fs.writeFileSync(SECRETS_PATH, payload, { mode: 0o600 });
    }

    static getOpenAIKey(): string {
        // Priority 1: Environment Variable (Overrides vault)
        if (process.env.OPENAI_API_KEY) return process.env.OPENAI_API_KEY;

        // Priority 2: Encrypted Vault
        if (!fs.existsSync(SECRETS_PATH)) {
            throw new Error("Vault is empty. Please visit Settings to configure your API Key.");
        }

        try {
            const payload = JSON.parse(fs.readFileSync(SECRETS_PATH, 'utf-8'));
            const key = this.getMasterKey();

            const decipher = crypto.createDecipheriv(
                ALGORITHM,
                key,
                Buffer.from(payload.iv, 'hex')
            );

            decipher.setAuthTag(Buffer.from(payload.tag, 'hex'));

            let decrypted = decipher.update(payload.data, 'hex', 'utf8');
            decrypted += decipher.final('utf8');

            return decrypted;
        } catch (error) {
            console.error("Vault Decryption Error", error);
            throw new Error("Failed to decrypt vault. The master key may have changed or the file is corrupted.");
        }
    }
}
