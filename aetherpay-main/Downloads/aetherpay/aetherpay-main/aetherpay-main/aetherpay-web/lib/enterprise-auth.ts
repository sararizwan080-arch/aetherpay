/**
 * Enterprise Authentication Service
 * 
 * Provides SSO (SAML/OAuth2), MFA (TOTP), and Role-Based Access Control.
 */

import crypto from "crypto";

// ============================================================================
// Types
// ============================================================================

export interface SSOConfig {
    provider: "SAML" | "OAUTH2" | "OIDC";
    entityId?: string;
    ssoUrl?: string;
    certificateBase64?: string;
    clientId?: string;
    clientSecret?: string;
    authorizationUrl?: string;
    tokenUrl?: string;
    userInfoUrl?: string;
    scopes?: string[];
}

export interface MFASetupResult {
    secret: string;
    qrCodeUrl: string;
    backupCodes: string[];
}

export interface MFAVerifyResult {
    valid: boolean;
    error?: string;
}

export interface Permission {
    resource: string;
    actions: ("read" | "write" | "delete" | "admin")[];
}

export interface Role {
    name: string;
    permissions: Permission[];
}

// ============================================================================
// TOTP MFA Service
// ============================================================================

export class TOTPService {
    private static readonly ALGORITHM = "sha1";
    private static readonly DIGITS = 6;
    private static readonly PERIOD = 30;

    /**
     * Generate a new TOTP secret for MFA setup
     */
    static generateSecret(): string {
        return crypto.randomBytes(20).toString("base64url");
    }

    /**
     * Generate QR code URL for authenticator apps
     */
    static getQRCodeUrl(secret: string, email: string, issuer: string = "AETHER"): string {
        const encodedSecret = this.base32Encode(Buffer.from(secret, "base64url"));
        return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${encodedSecret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
    }

    /**
     * Generate backup codes for account recovery
     */
    static generateBackupCodes(count: number = 8): string[] {
        const codes: string[] = [];
        for (let i = 0; i < count; i++) {
            codes.push(crypto.randomBytes(4).toString("hex").toUpperCase());
        }
        return codes;
    }

    /**
     * Verify a TOTP code
     */
    static verifyCode(secret: string, code: string, window: number = 1): boolean {
        const currentTime = Math.floor(Date.now() / 1000);

        // Check current period and adjacent periods (to handle clock drift)
        for (let i = -window; i <= window; i++) {
            const time = currentTime + (i * this.PERIOD);
            const expectedCode = this.generateCode(secret, time);
            if (expectedCode === code.padStart(6, "0")) {
                return true;
            }
        }

        return false;
    }

    /**
     * Generate TOTP code for a given timestamp
     */
    private static generateCode(secret: string, timestamp: number): string {
        const counter = Math.floor(timestamp / this.PERIOD);
        const buffer = Buffer.alloc(8);
        buffer.writeBigInt64BE(BigInt(counter));

        const hmac = crypto.createHmac(this.ALGORITHM, Buffer.from(secret, "base64url"));
        hmac.update(buffer);
        const hash = hmac.digest();

        const offset = hash[hash.length - 1] & 0x0f;
        const binary =
            ((hash[offset] & 0x7f) << 24) |
            ((hash[offset + 1] & 0xff) << 16) |
            ((hash[offset + 2] & 0xff) << 8) |
            (hash[offset + 3] & 0xff);

        const otp = binary % Math.pow(10, this.DIGITS);
        return otp.toString().padStart(this.DIGITS, "0");
    }

    /**
     * Base32 encode for authenticator apps
     */
    private static base32Encode(buffer: Buffer): string {
        const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
        let bits = 0;
        let value = 0;
        let output = "";

        for (const byte of buffer) {
            value = (value << 8) | byte;
            bits += 8;

            while (bits >= 5) {
                output += alphabet[(value >>> (bits - 5)) & 31];
                bits -= 5;
            }
        }

        if (bits > 0) {
            output += alphabet[(value << (5 - bits)) & 31];
        }

        return output;
    }
}

// ============================================================================
// SSO Service
// ============================================================================

export class SSOService {
    /**
     * Generate SAML authentication request
     */
    static generateSAMLRequest(config: SSOConfig, callbackUrl: string): {
        redirectUrl: string;
        requestId: string;
    } {
        const requestId = `_${crypto.randomUUID()}`;
        const issueInstant = new Date().toISOString();

        const samlRequest = `
            <samlp:AuthnRequest
                xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol"
                xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion"
                ID="${requestId}"
                Version="2.0"
                IssueInstant="${issueInstant}"
                ProtocolBinding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST"
                AssertionConsumerServiceURL="${callbackUrl}">
                <saml:Issuer>${config.entityId}</saml:Issuer>
            </samlp:AuthnRequest>
        `.trim();

        const encodedRequest = Buffer.from(samlRequest).toString("base64");
        const redirectUrl = `${config.ssoUrl}?SAMLRequest=${encodeURIComponent(encodedRequest)}`;

        return { redirectUrl, requestId };
    }

    /**
     * Generate OAuth2/OIDC authorization URL
     */
    static generateOAuthUrl(config: SSOConfig, callbackUrl: string, state: string): string {
        const params = new URLSearchParams({
            client_id: config.clientId || "",
            redirect_uri: callbackUrl,
            response_type: "code",
            scope: (config.scopes || ["openid", "profile", "email"]).join(" "),
            state,
        });

        return `${config.authorizationUrl}?${params.toString()}`;
    }

    /**
     * Exchange OAuth2 code for tokens
     */
    static async exchangeOAuthCode(
        config: SSOConfig,
        code: string,
        callbackUrl: string
    ): Promise<{
        accessToken: string;
        idToken?: string;
        refreshToken?: string;
        expiresIn: number;
    }> {
        const response = await fetch(config.tokenUrl!, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
                grant_type: "authorization_code",
                code,
                redirect_uri: callbackUrl,
                client_id: config.clientId || "",
                client_secret: config.clientSecret || "",
            }),
        });

        if (!response.ok) {
            throw new Error("Failed to exchange OAuth code");
        }

        const data = await response.json();
        return {
            accessToken: data.access_token,
            idToken: data.id_token,
            refreshToken: data.refresh_token,
            expiresIn: data.expires_in,
        };
    }

    /**
     * Get user info from OAuth provider
     */
    static async getOAuthUserInfo(
        config: SSOConfig,
        accessToken: string
    ): Promise<{
        id: string;
        email: string;
        name?: string;
        picture?: string;
    }> {
        const response = await fetch(config.userInfoUrl!, {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });

        if (!response.ok) {
            throw new Error("Failed to fetch user info");
        }

        const data = await response.json();
        return {
            id: data.sub || data.id,
            email: data.email,
            name: data.name,
            picture: data.picture,
        };
    }
}

// ============================================================================
// Role-Based Access Control (RBAC)
// ============================================================================

export class RBACService {
    private static readonly ROLES: Record<string, Role> = {
        ADMIN: {
            name: "Admin",
            permissions: [
                { resource: "*", actions: ["read", "write", "delete", "admin"] },
            ],
        },
        DEVELOPER: {
            name: "Developer",
            permissions: [
                { resource: "api_keys", actions: ["read", "write"] },
                { resource: "webhooks", actions: ["read", "write"] },
                { resource: "plugins", actions: ["read", "write"] },
                { resource: "transactions", actions: ["read"] },
                { resource: "logs", actions: ["read"] },
            ],
        },
        FINANCE: {
            name: "Finance",
            permissions: [
                { resource: "transactions", actions: ["read"] },
                { resource: "settlements", actions: ["read", "write"] },
                { resource: "payouts", actions: ["read", "write"] },
                { resource: "reports", actions: ["read"] },
                { resource: "refunds", actions: ["read", "write"] },
            ],
        },
        COMPLIANCE: {
            name: "Compliance",
            permissions: [
                { resource: "fraud", actions: ["read", "write"] },
                { resource: "disputes", actions: ["read", "write"] },
                { resource: "audit_logs", actions: ["read"] },
                { resource: "blocklist", actions: ["read", "write"] },
            ],
        },
        VIEWER: {
            name: "Viewer",
            permissions: [
                { resource: "*", actions: ["read"] },
            ],
        },
    };

    /**
     * Check if user has permission for an action
     */
    static hasPermission(
        userRole: string,
        resource: string,
        action: "read" | "write" | "delete" | "admin"
    ): boolean {
        const role = this.ROLES[userRole.toUpperCase()];
        if (!role) return false;

        for (const permission of role.permissions) {
            // Wildcard resource matches everything
            if (permission.resource === "*" || permission.resource === resource) {
                if (permission.actions.includes(action)) {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * Get all permissions for a role
     */
    static getPermissions(userRole: string): Permission[] {
        const role = this.ROLES[userRole.toUpperCase()];
        return role?.permissions || [];
    }

    /**
     * Get all available roles
     */
    static getAllRoles(): Role[] {
        return Object.values(this.ROLES);
    }
}

// ============================================================================
// Enterprise Auth API
// ============================================================================

export class EnterpriseAuthService {
    /**
     * Setup MFA for a user
     */
    static async setupMFA(userId: string, email: string): Promise<MFASetupResult> {
        const secret = TOTPService.generateSecret();
        const qrCodeUrl = TOTPService.getQRCodeUrl(secret, email);
        const backupCodes = TOTPService.generateBackupCodes();

        // In production, store encrypted secret and hashed backup codes
        // For now, return them directly
        return {
            secret,
            qrCodeUrl,
            backupCodes,
        };
    }

    /**
     * Verify MFA code
     */
    static verifyMFA(secret: string, code: string): MFAVerifyResult {
        const valid = TOTPService.verifyCode(secret, code);
        return {
            valid,
            error: valid ? undefined : "Invalid verification code",
        };
    }

    /**
     * Check authorization
     */
    static authorize(
        userRole: string,
        resource: string,
        action: "read" | "write" | "delete" | "admin"
    ): { allowed: boolean; reason?: string } {
        const allowed = RBACService.hasPermission(userRole, resource, action);
        return {
            allowed,
            reason: allowed ? undefined : `Role ${userRole} does not have ${action} permission on ${resource}`,
        };
    }
}
