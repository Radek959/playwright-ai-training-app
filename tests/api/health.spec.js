import { test, expect } from '@playwright/test';

test('smoke: GET /api/health returns status ok', async ({ request }) => {
  const response = await request.get('/api/health');

  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({ status: 'ok' });
});
