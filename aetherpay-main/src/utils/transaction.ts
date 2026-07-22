import crypto from 'crypto';
import { env } from '../config/env';

export function buildTransactionKey(publicKey: string, privateKey: string, nonce: string): string {
    const input = `${publicKey}${nonce}${privateKey}`;
    const hash = crypto.createHash('sha256').update(input, 'utf8').digest();
    return hash.toString('base64');
}

export function buildTransactionAuth(nonce?: string) {
    const now = nonce || Math.floor(Date.now() / 1000).toString();
    if (!env.PSP_PUBLIC_KEY || !env.PSP_PRIVATE_KEY) {
        throw new Error('PSP_PUBLIC_KEY or PSP_PRIVATE_KEY not configured');
    }

    return {
        public_key: env.PSP_PUBLIC_KEY,
        nonce: now,
        transaction_key: buildTransactionKey(env.PSP_PUBLIC_KEY, env.PSP_PRIVATE_KEY, now),
    };
}

export default { buildTransactionKey, buildTransactionAuth };
