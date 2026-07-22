import "@testing-library/jest-dom";
import { vi } from "vitest";

// Mock Next.js router
vi.mock("next/navigation", () => ({
    useRouter: () => ({
        push: vi.fn(),
        replace: vi.fn(),
        prefetch: vi.fn(),
        back: vi.fn(),
    }),
    usePathname: () => "/dashboard",
    useSearchParams: () => new URLSearchParams(),
}));

// Mock next-auth
vi.mock("next-auth/react", () => ({
    useSession: () => ({
        data: {
            user: {
                id: "test-user-id",
                email: "test@example.com",
                name: "Test User",
                merchantId: "test-merchant-id",
            },
        },
        status: "authenticated",
    }),
    signIn: vi.fn(),
    signOut: vi.fn(),
}));

// Mock Prisma
vi.mock("@/lib/db", () => ({
    prisma: {
        merchant: {
            findFirst: vi.fn(),
            findUnique: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
        },
        transaction: {
            findMany: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            count: vi.fn(),
        },
        pSPConnection: {
            findMany: vi.fn(),
            findFirst: vi.fn(),
        },
        blocklist: {
            findFirst: vi.fn(),
            findMany: vi.fn(),
            create: vi.fn(),
        },
        fraudRule: {
            findMany: vi.fn(),
        },
        threeDSLog: {
            create: vi.fn(),
            groupBy: vi.fn(),
        },
    },
}));

// Mock fetch
global.fetch = vi.fn();

// Mock console for cleaner test output
vi.spyOn(console, "log").mockImplementation(() => { });
vi.spyOn(console, "warn").mockImplementation(() => { });
