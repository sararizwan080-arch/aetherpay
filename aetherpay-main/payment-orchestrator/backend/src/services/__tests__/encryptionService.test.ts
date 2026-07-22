/**
 * Encryption Service Unit Tests
 * 
 * Tests for PCI-compliant envelope encryption.
 */

import { describe, expect, test, beforeAll, afterAll, jest } from '@jest/globals';
import crypto from 'crypto';

// Mock the KMS service
jest.mock('../kmsService', () => {
    // Storage for DEK mocking - simulates KMS key management
    const dekStorage = new Map<string, Buffer>();
    let dekCounter = 0;
    
    const generateDataKey = jest.fn<() => Promise<{ plaintext: Buffer; ciphertext: Buffer; keyId: string }>>().mockImplementation(() => {
        // Generate a random 32-byte DEK
        const plainDek = crypto.randomBytes(32);
        const wrappedDek = crypto.randomBytes(48); // fake wrapped DEK
        const keyId = `test-key-${++dekCounter}`;
        
        // Store the DEK so decrypt can retrieve it with the same keyId
        dekStorage.set(keyId, plainDek);
        
        return Promise.resolve({
            plaintext: plainDek,
            ciphertext: wrappedDek,
            keyId
        });
    });
    
    // KMS decrypt retrieves the stored DEK using keyId
    const decrypt = jest.fn<() => Promise<Buffer>>().mockImplementation((wrappedDek: Buffer, keyId?: string) => {
        // For testing, we store the DEK in a map indexed by keyId
        // In real KMS, the keyId would be used to decrypt the wrappedDek
        if (keyId && dekStorage.has(keyId)) {
            return Promise.resolve(dekStorage.get(keyId)!);
        }
        
        // Fallback: return a consistent test DEK
        return Promise.resolve(Buffer.alloc(32).fill(0xaa));
    });

    return {
        __esModule: true,
        default: {
            generateDataKey,
            decrypt,
        }
    };
});

// Restore the real module so these tests exercise the encryption logic.
jest.unmock('../encryptionService');
const encryptionService = jest.requireActual('../encryptionService') as typeof import('../encryptionService');

describe('EncryptionService', () => {
    describe('encrypt', () => {
        test('should encrypt plaintext and return structured data', async () => {
            const plaintext = 'sensitive-card-data-4111111111111111';

            const result = await encryptionService.encrypt(plaintext);

            expect(result).toHaveProperty('version', 2);
            expect(result).toHaveProperty('keyId');
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('iv');
            expect(result).toHaveProperty('authTag');
            expect(result).toHaveProperty('encryptedKey');

            // Data should be hex encoded
            expect(result.iv).toMatch(/^[0-9a-f]+$/i);
            expect(result.authTag).toMatch(/^[0-9a-f]+$/i);
            expect(result.data).toMatch(/^[0-9a-f]+$/i);
        });

        test('should produce different ciphertext for same plaintext (random IV)', async () => {
            const plaintext = 'test-data-12345';

            const result1 = await encryptionService.encrypt(plaintext);
            const result2 = await encryptionService.encrypt(plaintext);

            // IV should be different (probabilistic, but extremely unlikely to collide)
            expect(result1.iv).not.toBe(result2.iv);
            // Ciphertext should be different due to different IV
            expect(result1.data).not.toBe(result2.data);
        });

        test('should set version to 2 for envelope encryption', async () => {
            const result = await encryptionService.encrypt('any-data');
            expect(result.version).toBe(2);
        });
    });

    describe('decrypt', () => {
        test('should decrypt encrypted data back to plaintext', async () => {
            const originalPlaintext = 'my-secret-card-number-4242424242424242';

            const encrypted = await encryptionService.encrypt(originalPlaintext);
            const decrypted = await encryptionService.decrypt(encrypted);

            expect(decrypted).toBe(originalPlaintext);
        });

        test('should throw error for v1 legacy encryption', async () => {
            const legacyData = {
                version: 1,
                keyId: 'old-key',
                data: 'encrypted-data',
                iv: 'iv-hex',
                authTag: 'tag-hex',
                salt: 'salt-hex'
            };

            await expect(encryptionService.decrypt(legacyData)).rejects.toThrow(
                'Legacy v1 encryption not supported'
            );
        });

        test('should throw error if encryptedKey is missing for v2', async () => {
            const badData = {
                version: 2,
                keyId: 'key-id',
                data: 'encrypted-data',
                iv: 'iv-hex',
                authTag: 'tag-hex',
                salt: ''
                // Missing encryptedKey
            };

            await expect(encryptionService.decrypt(badData)).rejects.toThrow(
                'Missing encrypted key'
            );
        });
    });

    describe('hash', () => {
        test('should produce consistent hash for same input', async () => {
            const data = '4111111111111111';

            const hash1 = await encryptionService.hash(data);
            const hash2 = await encryptionService.hash(data);

            expect(hash1).toBe(hash2);
        });

        test('should produce different hashes for different inputs', async () => {
            const hash1 = await encryptionService.hash('4111111111111111');
            const hash2 = await encryptionService.hash('4242424242424242');

            expect(hash1).not.toBe(hash2);
        });

        test('should return hex-encoded SHA-256 hash', async () => {
            const hash = await encryptionService.hash('test-data');

            // SHA-256 produces 64 hex characters
            expect(hash).toMatch(/^[0-9a-f]{64}$/i);
        });
    });

    describe('encryptCardData', () => {
        test('should strip CVV before encryption (PCI-DSS requirement)', async () => {
            const cardData = {
                number: '4111111111111111',
                expiryMonth: '12',
                expiryYear: '2025',
                cvv: '123' // This MUST be stripped
            };

            const encrypted = await encryptionService.encryptCardData(cardData);
            const decrypted = await encryptionService.decryptCardData(encrypted);

            // CVV should NOT be present in decrypted data
            expect(decrypted).not.toHaveProperty('cvv');
            expect(decrypted).not.toHaveProperty('cvc');

            // Other fields should be present
            expect(decrypted.number).toBe('4111111111111111');
            expect(decrypted.expiryMonth).toBe('12');
            expect(decrypted.expiryYear).toBe('2025');
        });

        test('should also strip cvc field', async () => {
            const cardData = {
                number: '5555555555554444',
                expiryMonth: '06',
                expiryYear: '2026',
                cvc: '456'
            };

            const encrypted = await encryptionService.encryptCardData(cardData);
            const decrypted = await encryptionService.decryptCardData(encrypted);

            expect(decrypted).not.toHaveProperty('cvc');
        });
    });

    describe('reEncrypt', () => {
        test('should decrypt and re-encrypt data with new key', async () => {
            const originalPlaintext = 'data-to-reencrypt';

            const encrypted1 = await encryptionService.encrypt(originalPlaintext);
            const encrypted2 = await encryptionService.reEncrypt(encrypted1);

            // Should have different IV (new encryption)
            expect(encrypted2.iv).not.toBe(encrypted1.iv);

            // Should still decrypt to same value
            const decrypted = await encryptionService.decrypt(encrypted2);
            expect(decrypted).toBe(originalPlaintext);
        });
    });

    describe('getCurrentKeyVersion', () => {
        test('should return version 2 for envelope encryption', () => {
            expect(encryptionService.getCurrentKeyVersion()).toBe(2);
        });
    });
});
