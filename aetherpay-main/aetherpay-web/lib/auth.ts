import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const authOptions: NextAuthOptions = {
    secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET || "aetherpay-production-secret-key-32-chars-min",
    adapter: PrismaAdapter(prisma),
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) {
                    console.log("[Auth] Missing credentials");
                    return null;
                }

                console.log("[Auth] Authorizing:", credentials.email);
                const user = await prisma.user.findUnique({
                    where: { email: credentials.email }
                });

                if (!user || !user.password) {
                    console.log("[Auth] User not found or no password:", credentials.email);
                    return null;
                }

                const isPasswordValid = await bcrypt.compare(
                    credentials.password,
                    user.password
                );

                if (!isPasswordValid) {
                    console.log("[Auth] Invalid password for:", credentials.email);
                    return null;
                }

                if (!user.emailVerified) {
                    console.log("[Auth] Email not verified for:", credentials.email);
                    throw new Error("Email not verified");
                }

                console.log(`[SecurityAuditor] Auth success: ${user.id} | Session: ${Math.random().toString(36).substring(7)}`);
                return {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    merchantId: user.merchantId,
                    securityStamp: new Date().toISOString()
                };
            }
        })
    ],
    session: {
        strategy: "jwt",
    },
    pages: {
        signIn: "/auth/signin",
    },
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.role = (user as any).role;
                token.id = user.id;
                token.merchantId = (user as any).merchantId;
            }
            return token;
        },
        async session({ session, token }) {
            if (session?.user) {
                (session.user as any).role = token.role as string;
                (session.user as any).id = token.id as string;
                (session.user as any).merchantId = token.merchantId as string;
            }
            return session;
        },
    },
};
