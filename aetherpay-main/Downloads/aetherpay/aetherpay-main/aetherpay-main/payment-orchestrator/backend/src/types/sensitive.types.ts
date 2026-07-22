/**
 * Sensitive Data Types
 * 
 * Strict types for handling PANs, CVVs, and other sensitive data.
 * Prevents accidental logging or exposure by overriding toString/toJSON.
 * 
 * Usage:
 * const pan: Sensitive<string> = new Sensitive('4111111111111111');
 * console.log(pan); // Prints "[SENSITIVE]"
 * const raw = pan.reveal(); // '4111111111111111'
 */

export class Sensitive<T> {
    private value: T;

    constructor(value: T) {
        this.value = value;
    }

    /**
     * Explicitly reveal the sensitive value.
     * Use sparingly and only when necessary for processing (e.g. sending to PSP).
     */
    reveal(): T {
        return this.value;
    }

    /**
     * Masked representation for logging/debugging.
     */
    toString(): string {
        return '[SENSITIVE]';
    }

    /**
     * Prevent JSON serialization of the raw value.
     */
    toJSON(): string {
        return '[SENSITIVE]';
    }
}

/**
 * Specific types for Payment Data
 */
export type PAN = Sensitive<string>;
export type CVV = Sensitive<string>;

/**
 * Utility to wrap strings in Sensitive
 */
export function sensitive(value: string): Sensitive<string> {
    return new Sensitive(value);
}
