import { AfterAll, BeforeAll, Given, Then, When } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import { type ChildProcess, execSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';

const BASE_URL = 'http://localhost:7133';

let serverProcess: ChildProcess | undefined;
let lastResponse: Response | undefined;

async function isServerRunning(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/health`);
    return res.status < 500;
  } catch {
    return false;
  }
}

async function waitForServer(maxWaitMs = 15000): Promise<void> {
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    if (await isServerRunning()) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Backend service did not become ready within ${maxWaitMs}ms`);
}

BeforeAll(async function () {
  if (await isServerRunning()) return;

  if (!existsSync('./dist/main.js')) {
    execSync('pnpm run build', { stdio: 'inherit' });
  }

  serverProcess = spawn('node', ['dist/main.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      MOCK_INFRA: '1',
      DATABASE_URL: 'postgresql://mock:mock@localhost:5432/mock',
      JWT_ISSUER: 'billing-app-test',
      JWT_AUDIENCE: 'billing-app-test-client',
      JWT_SECRET: 'test-secret-for-testing-only-min-32-chars',
      JWT_TTL_SECONDS: '3600',
      PORT: '7133',
      CORS_ALLOWED_ORIGINS: 'http://localhost:6482',
    },
    stdio: 'pipe',
  });

  await waitForServer();
});

AfterAll(async function () {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 500));
    serverProcess = undefined;
  }
});

Given('the backend service is running with mock infrastructure', async function () {
  assert.ok(await isServerRunning(), 'Backend service is not running');
});

When('a GET request is made to {string}', async function (path: string) {
  lastResponse = await fetch(`${BASE_URL}${path}`);
});

When(
  'a GET request is made to {string} with origin {string}',
  async function (path: string, origin: string) {
    lastResponse = await fetch(`${BASE_URL}${path}`, {
      headers: { Origin: origin },
    });
  },
);

When('a GET request is made to {string} without authorization', async function (path: string) {
  lastResponse = await fetch(`${BASE_URL}${path}`);
});

Then('the response status should be {int}', async function (expectedStatus: number) {
  assert.ok(lastResponse, 'No response recorded');
  assert.strictEqual(lastResponse.status, expectedStatus);
});

Then('the response body should contain status {string}', async function (expectedStatus: string) {
  assert.ok(lastResponse, 'No response recorded');
  const body = (await lastResponse.clone().json()) as Record<string, unknown>;
  assert.strictEqual(body['status'], expectedStatus);
});

Then(
  'the response should include Access-Control-Allow-Origin header {string}',
  function (expectedOrigin: string) {
    assert.ok(lastResponse, 'No response recorded');
    const acao = lastResponse.headers.get('access-control-allow-origin');
    assert.strictEqual(acao, expectedOrigin);
  },
);

Then('the response should not include Access-Control-Allow-Origin header', function () {
  assert.ok(lastResponse, 'No response recorded');
  const acao = lastResponse.headers.get('access-control-allow-origin');
  assert.strictEqual(
    acao,
    null,
    `Expected no Access-Control-Allow-Origin header but got: ${acao}`,
  );
});
