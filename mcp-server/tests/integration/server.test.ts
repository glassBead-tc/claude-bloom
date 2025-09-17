import http from 'http';
import { spawn, type ChildProcess } from 'child_process';
import path from 'path';

const PORT = 3100;
let serverProcess: ChildProcess | undefined;

function waitForServer(port: number, timeout = 10000): Promise<void> {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.request({ hostname: '127.0.0.1', port, path: '/', method: 'GET' }, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', (err) => {
        if (Date.now() - start > timeout) {
          reject(err);
        } else {
          setTimeout(attempt, 200);
        }
      });
      req.end();
    };
    attempt();
  });
}

function post(pathname: string, body: any): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: PORT,
        path: pathname,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({ status: res.statusCode ?? 0, text: data });
        });
      },
    );
    req.on('error', reject);
    req.write(JSON.stringify(body));
    req.end();
  });
}

beforeAll(async () => {
  serverProcess = spawn('node', ['--loader', 'ts-node/esm', 'src/server.ts'], {
    cwd: path.join(__dirname, '..', '..'),
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  });
  await waitForServer(PORT);
}, 15000);

afterAll(async () => {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    await new Promise((resolve) => {
      serverProcess?.once('exit', () => resolve(undefined));
    });
    serverProcess = undefined;
  }
}, 5000);

test('sequential-thoughts returns summary', async () => {
  const res = await post('/sequential-thoughts', { thoughts: [{ kind: 'goal', content: 'test' }] });
  expect(res.status).toBe(200);
  expect(res.text).toContain('goal:1');
});
