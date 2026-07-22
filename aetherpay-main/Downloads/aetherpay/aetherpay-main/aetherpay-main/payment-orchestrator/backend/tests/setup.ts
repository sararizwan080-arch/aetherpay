import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.test' }); // Prefer test env if exists, else default

const prisma = new PrismaClient();

beforeAll(async () => {
    // Optional: Connect to test DB
});

afterAll(async () => {
    await prisma.$disconnect();
});
