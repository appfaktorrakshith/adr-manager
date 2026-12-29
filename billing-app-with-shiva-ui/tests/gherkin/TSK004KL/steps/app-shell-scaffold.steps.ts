import { Given, When, Then, Before, After } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import * as http from 'node:http';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const DIST_DIR = path.join(PROJECT_ROOT, 'dist');

// ─── State shared across steps within a scenario ───────────────────────────
let mockServer: http.Server | null = null;
let mockServerPort = 0;
let receivedHeaders: Record<string, string> = {};
let unauthorizedCallCount = 0;

// ─── Build scenario helpers ─────────────────────────────────────────────────
let buildRan = false;
let buildError: Error | null = null;

Before(function () {
  receivedHeaders = {};
  unauthorizedCallCount = 0;
});

After(async function () {
  if (mockServer) {
    await new Promise<void>((resolve) => mockServer!.close(() => resolve()));
    mockServer = null;
  }
});

// ─── Scenario: Build ────────────────────────────────────────────────────────

Given('the billing-app-with-shiva-ui project has dependencies installed', function () {
  const nodeModulesPath = path.join(PROJECT_ROOT, 'node_modules');
  if (!fs.existsSync(nodeModulesPath)) {
    execSync('npm ci --ignore-scripts', { cwd: PROJECT_ROOT, stdio: 'pipe' });
  }
});

When('the build script runs', function () {
  try {
    execSync('npm run build', { cwd: PROJECT_ROOT, stdio: 'pipe' });
    buildRan = true;
    buildError = null;
  } catch (err) {
    buildError = err as Error;
    buildRan = false;
  }
});

Then(/^dist\/index\.html is produced$/, function () {
  if (buildError) throw buildError;
  assert.ok(buildRan, 'Build did not run');
  const indexPath = path.join(DIST_DIR, 'index.html');
  assert.ok(fs.existsSync(indexPath), `dist/index.html not found at ${indexPath}`);
});

Then(/^all script references in dist\/index\.html resolve to existing files in dist$/, function () {
  const indexPath = path.join(DIST_DIR, 'index.html');
  const html = fs.readFileSync(indexPath, 'utf-8');

  const srcMatches = [...html.matchAll(/src="([^"]+)"/g)].map((m) => m[1]);
  const hrefMatches = [...html.matchAll(/href="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((h) => h.endsWith('.css') || h.endsWith('.js'));

  const refs = [...srcMatches, ...hrefMatches].filter(
    (r) => r.startsWith('/') && !r.startsWith('//'),
  );

  for (const ref of refs) {
    const filePath = path.join(DIST_DIR, ref);
    assert.ok(fs.existsSync(filePath), `Referenced file not found: ${ref}`);
  }
});

Then(
  /^dist\/index\.html contains no \/vite\.svg or \/favicon\.ico references$/,
  function () {
    const indexPath = path.join(DIST_DIR, 'index.html');
    const html = fs.readFileSync(indexPath, 'utf-8');
    assert.ok(!html.includes('/vite.svg'), 'dist/index.html contains /vite.svg reference');
    assert.ok(!html.includes('/favicon.ico'), 'dist/index.html contains /favicon.ico reference');
  },
);

Then('the dist directory contains no localhost:7133 references', function () {
  function scanDir(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        scanDir(fullPath);
      } else if (entry.isFile()) {
        const content = fs.readFileSync(fullPath, 'utf-8');
        assert.ok(
          !content.includes('localhost:7133'),
          `Found localhost:7133 in ${fullPath}`,
        );
      }
    }
  }
  scanDir(DIST_DIR);
});

// ─── Scenario: Bearer header ─────────────────────────────────────────────────

Given('a mock HTTP server listening on a free port', function () {
  return new Promise<void>((resolve, reject) => {
    mockServer = http.createServer((req, res) => {
      if (req.headers) {
        Object.entries(req.headers).forEach(([k, v]) => {
          if (typeof v === 'string') receivedHeaders[k] = v;
        });
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{}');
    });
    mockServer.listen(0, '127.0.0.1', () => {
      const addr = mockServer!.address() as { port: number };
      mockServerPort = addr.port;
      resolve();
    });
    mockServer.on('error', reject);
  });
});

Given('the api client is configured with token {string}', async function (token: string) {
  const { _setConfigForTest } = await import('../../../../src/lib/runtime-config.js');
  _setConfigForTest({ apiBaseUrl: `http://127.0.0.1:${mockServerPort}` });

  const { createApiClient } = await import('../../../../src/lib/api-client.js');
  this.apiClient = createApiClient({
    getToken: () => token,
    onUnauthorized: () => { unauthorizedCallCount++; },
  });
});

When('the api client makes a GET request to the mock server root path', async function () {
  await this.apiClient.request('/');
});

Then(
  'the mock server received an Authorization header {string}',
  function (expectedValue: string) {
    assert.strictEqual(
      receivedHeaders['authorization'],
      expectedValue,
      `Expected Authorization: ${expectedValue}, got: ${receivedHeaders['authorization']}`,
    );
  },
);

// ─── Scenario: 401 onUnauthorized callback ───────────────────────────────────

Given('a mock HTTP server that always returns 401', function () {
  return new Promise<void>((resolve, reject) => {
    mockServer = http.createServer((_req, res) => {
      res.writeHead(401);
      res.end('Unauthorized');
    });
    mockServer.listen(0, '127.0.0.1', () => {
      const addr = mockServer!.address() as { port: number };
      mockServerPort = addr.port;
      resolve();
    });
    mockServer.on('error', reject);
  });
});

Given('the api client is configured with an onUnauthorized callback', async function () {
  const { _setConfigForTest } = await import('../../../../src/lib/runtime-config.js');
  _setConfigForTest({ apiBaseUrl: `http://127.0.0.1:${mockServerPort}` });

  const { createApiClient } = await import('../../../../src/lib/api-client.js');
  this.apiClient = createApiClient({
    getToken: () => null,
    onUnauthorized: () => { unauthorizedCallCount++; },
  });
});

Then('the onUnauthorized callback was called exactly once', function () {
  assert.strictEqual(unauthorizedCallCount, 1, `Expected onUnauthorized called 1 time, got ${unauthorizedCallCount}`);
});

// ─── Scenario: Runtime config script ─────────────────────────────────────────

let tempDir = '';
let configJsonPath = '';

Given('VITE_API_BASE_URL is set to {string}', function (url: string) {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rt-config-test-'));
  this.apiBaseUrl = url;
});

When(/^the docker\/40-runtime-config\.sh script runs in a temp directory$/, function () {
  const scriptPath = path.join(PROJECT_ROOT, 'docker', '40-runtime-config.sh');
  configJsonPath = path.join(tempDir, 'config.json');
  execSync(`sh "${scriptPath}"`, {
    cwd: PROJECT_ROOT,
    env: {
      ...process.env,
      VITE_API_BASE_URL: this.apiBaseUrl as string,
      WEBROOT: tempDir,
    },
    stdio: 'pipe',
  });
});

Then(
  'the generated config.json contains apiBaseUrl {string}',
  function (expectedUrl: string) {
    assert.ok(fs.existsSync(configJsonPath), `config.json not found at ${configJsonPath}`);
    const content = JSON.parse(fs.readFileSync(configJsonPath, 'utf-8')) as {
      apiBaseUrl: string;
    };
    assert.strictEqual(
      content.apiBaseUrl,
      expectedUrl,
      `Expected apiBaseUrl ${expectedUrl}, got ${content.apiBaseUrl}`,
    );
    fs.rmSync(tempDir, { recursive: true, force: true });
  },
);
