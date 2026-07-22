const prisma: any = new Proxy({}, {
    get(_target, prop) {
        if (prop === '$connect' || prop === '$disconnect') {
            return async () => undefined;
        }

        if (prop === '$transaction') {
            return async (callback: (tx: any) => any) => callback(prisma);
        }

        return new Proxy({}, {
            get: () => new Proxy({}, {
                get: () => undefined
            })
        });
    }
});

export * from '@prisma/client';

export const PayoutMethod = {
    CRYPTO_USDC: 'CRYPTO_USDC'
} as const;
export type PayoutMethod = (typeof PayoutMethod)[keyof typeof PayoutMethod];

export const PspVisibility = {
    HIDDEN: 'HIDDEN'
} as const;
export type PspVisibility = (typeof PspVisibility)[keyof typeof PspVisibility];

export default prisma;
