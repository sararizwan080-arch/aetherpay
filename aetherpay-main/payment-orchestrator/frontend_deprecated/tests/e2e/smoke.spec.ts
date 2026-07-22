import { test, expect } from '@playwright/test';

test.describe('Payment Link Flow', () => {
    // Use a unique ID for this test run to avoid collisions
    const uniqueId = Date.now().toString();
    const testEmail = `test-${uniqueId}@example.com`;

    test.beforeEach(async ({ page }) => {
        // Navigate to the dashboard (requires auth, so we might need to mock or login)
        // For this e2e, we'll test the public payment link page if possible, 
        // or mock the auth for dashboard access.
        // Given we don't have a robust auth bypass for E2E yet, let's test a public page if available.
        // Actually, let's try to login first if I had credentials. 
        // Since I don't want to expose credentials in code, and we are in dev mode...
        // Let's rely on the fact that we can mock the session or just test the public link interface.

        // Assuming we have a public payment link slug "pl_test_123" created via seed or API
        // For now, let's test the "Health Check" endpoint as a smoke test
        // and then try to hit the dashboard login page.
    });

    test('Health check endpoint is up', async ({ request }) => {
        const health = await request.get('/api/health');
        expect(health.ok()).toBeTruthy();
        const json = await health.json();
        expect(json.status).toBe('healthy');
    });

    test('Public Home Page loads', async ({ page }) => {
        await page.goto('/');
        // Expect the title to contain AETHER
        await expect(page).toHaveTitle(/AETHER/);
    });

    // Skipped until we have a seed for payment links
    test.skip('Payment Link Page loads', async ({ page }) => {
        await page.goto('/pay/pl_test_mock');
        await expect(page.getByText('Payment')).toBeVisible();
    });
});
