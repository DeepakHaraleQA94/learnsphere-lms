'use strict';

const http = require('node:http');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const PROBLEMS = require('./problems.json');

const PORT = Number.parseInt(process.env.PORT || '9090', 10);
const RUNNER_IMAGE = process.env.CODELAB_RUNNER_IMAGE || 'learnsphere-codelab-runner:local';
const MAX_BODY_BYTES = 256 * 1024;
const MAX_SOURCE_BYTES = 128 * 1024;
const MAX_INPUT_BYTES = 64 * 1024;
const MAX_OUTPUT_BYTES = 64 * 1024;
const CONTAINER_TIMEOUT_MS = 8000;
const MAX_CONCURRENT_EXECUTIONS = 2;
const EXECUTABLE_LANGUAGES = new Set([
  'java',
  'python',
  'c',
  'cpp',
  'javascript',
  'typescript',
  'php',
  'sql'
]);
let activeExecutions = 0;

if (!/^[a-zA-Z0-9][a-zA-Z0-9._/:@-]{0,255}$/.test(RUNNER_IMAGE)) {
  throw new Error('CODELAB_RUNNER_IMAGE must be a valid Docker image reference.');
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function validateRequest(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { error: 'Request body must be a JSON object.' };
  }

  const language = typeof value.language === 'string' ? value.language.toLowerCase() : '';
  if (!EXECUTABLE_LANGUAGES.has(language)) {
    return { error: `Unsupported executable language: ${language || '(missing)'}.` };
  }

  if (typeof value.sourceCode !== 'string' || !value.sourceCode.trim()) {
    return { error: 'Source code cannot be empty.' };
  }
  if (Buffer.byteLength(value.sourceCode, 'utf8') > MAX_SOURCE_BYTES) {
    return { error: 'Source code exceeds the 128 KB limit.' };
  }

  const customInput = typeof value.customInput === 'string' ? value.customInput : '';
  if (Buffer.byteLength(customInput, 'utf8') > MAX_INPUT_BYTES) {
    return { error: 'Custom input exceeds the 64 KB limit.' };
  }

  const action = value.action === undefined ? 'SUBMIT' : value.action;
  if (action !== 'RUN' && action !== 'SUBMIT') {
    return { error: 'Action must be RUN or SUBMIT.' };
  }

  const problemId = typeof value.problemId === 'string' ? value.problemId : '';
  if (action === 'SUBMIT' && !Object.prototype.hasOwnProperty.call(PROBLEMS, problemId)) {
    return { error: 'Unknown CodeLab problem.', status: 404 };
  }

  const testCases = action === 'RUN'
    ? [{ id: 'custom', input: customInput, expectedOutput: '', isHidden: false }]
    : PROBLEMS[problemId];

  return {
    value: {
      problemId,
      action,
      language,
      sourceCode: value.sourceCode,
      customInput,
      testCases
    }
  };
}

function buildDockerArgs(cidFile, image = RUNNER_IMAGE) {
  return [
    'run',
    '--rm',
    '--init',
    '--cidfile', cidFile,
    '--network=none',
    '--cpus=0.5',
    '--memory=256m',
    '--memory-swap=256m',
    '--pids-limit=64',
    '--read-only',
    '--tmpfs', '/tmp:rw,nosuid,nodev,size=64m',
    '--security-opt=no-new-privileges',
    '--cap-drop=ALL',
    '--user=65532:65532',
    '--workdir=/tmp',
    '--ulimit=nofile=64:64',
    '--stop-timeout=1',
    '--pull=never',
    '-i',
    image,
    'node',
    '/opt/runner.js'
  ];
}

function cleanupContainer(cidFile) {
  try {
    const containerId = fs.readFileSync(cidFile, 'utf8').trim();
    if (containerId) {
      const cleanup = spawn('docker', ['rm', '-f', containerId], {
        stdio: 'ignore',
        windowsHide: true
      });
      cleanup.on('error', () => {});
    }
  } catch {
    // Docker may not have created a container or cid file.
  }
  try {
    fs.unlinkSync(cidFile);
  } catch {
    // The cid file may already have been removed.
  }
}

function runInContainer(payload) {
  return new Promise((resolve, reject) => {
    const cidFile = path.join(os.tmpdir(), `intelskill-codelab-${randomUUID()}.cid`);
    const args = buildDockerArgs(cidFile);
    let stdout = '';
    let stderr = '';
    let settled = false;
    const startedAt = process.hrtime.bigint();
    const child = spawn('docker', args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });

    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) cleanupContainer(cidFile);
      else {
        try {
          fs.unlinkSync(cidFile);
        } catch {
          // Docker may have already removed the temporary cid file.
        }
      }
      if (error) reject(error);
      else resolve({
        ...result,
        elapsedMs: Number(process.hrtime.bigint() - startedAt) / 1e6
      });
    };

    const timer = setTimeout(() => {
      child.kill();
      finish(new Error('Sandbox execution exceeded the 8 second wall-clock limit.'));
    }, CONTAINER_TIMEOUT_MS);

    child.on('error', error => {
      finish(new Error(error.code === 'ENOENT'
        ? 'Docker is not installed or is not available on the compiler service PATH.'
        : `Unable to start the isolated compiler container: ${error.message}`));
    });

    child.stdout.on('data', chunk => {
      if (Buffer.byteLength(stdout) + chunk.length > MAX_OUTPUT_BYTES) {
        child.kill();
        finish(new Error('Sandbox output exceeded the 64 KB limit.'));
        return;
      }
      stdout += chunk.toString('utf8');
    });

    child.stderr.on('data', chunk => {
      if (Buffer.byteLength(stderr) + chunk.length > MAX_OUTPUT_BYTES) {
        child.kill();
        finish(new Error('Sandbox error output exceeded the 64 KB limit.'));
        return;
      }
      stderr += chunk.toString('utf8');
    });

    child.on('close', code => {
      if (settled) return;
      finish(null, { code, stdout, stderr });
    });

    child.stdin.on('error', error => {
      if (error.code !== 'EPIPE') finish(error);
    });
    child.stdin.end(JSON.stringify(payload));
  });
}

async function executeTestCase(request, testCase, run = runInContainer) {
  const execution = await run({
    language: request.language,
    sourceCode: request.sourceCode,
    input: testCase.input
  });

  let result;
  try {
    result = JSON.parse(execution.stdout);
  } catch {
    throw new Error('The isolated runner returned an invalid response.');
  }

  const actualOutput = typeof result.stdout === 'string' ? result.stdout.trim() : '';
  const expectedOutput = testCase.expectedOutput.trim();
  const passed = result.ok === true && (request.action === 'RUN' || actualOutput === expectedOutput);
  const isHidden = testCase.isHidden === true;

  const publicResult = isHidden
    ? {
        testCaseId: testCase.id,
        passed,
        isHidden: true,
        executionTime: `${Math.max(0.1, execution.elapsedMs).toFixed(1)} ms`
      }
    : {
        testCaseId: testCase.id,
        passed,
        input: testCase.input,
        expectedOutput: testCase.expectedOutput,
        actualOutput: result.ok ? actualOutput : `${result.stage || 'Execution'} Error: ${result.error || execution.stderr}`,
        isHidden: false,
        executionTime: `${Math.max(0.1, execution.elapsedMs).toFixed(1)} ms`
      };
  Object.defineProperty(publicResult, 'compilationError', {
    value: result.ok !== true && /compil/i.test(result.stage || ''),
    enumerable: false
  });
  return publicResult;
}

async function handleExecute(body, run = runInContainer) {
  const validation = validateRequest(body);
  if (validation.error) return { status: validation.status || 400, payload: { error: validation.error } };

  const request = validation.value;
  const startedAt = process.hrtime.bigint();
  const results = [];

  for (const testCase of request.testCases) {
    results.push(await executeTestCase(request, testCase, run));
  }

  const passedCount = results.filter(result => result.passed).length;
  const firstVisible = results.find(result => !result.isHidden);
  const compilationError = results.some(result => result.compilationError);
  const runtimeError = results.some(result => !result.passed);
  let status;
  if (compilationError) status = 'COMPILATION_ERROR';
  else if (request.action === 'RUN') status = runtimeError ? 'RUNTIME_ERROR' : 'EXECUTED';
  else status = passedCount === results.length ? 'PASSED' : 'FAILED';
  const publicResults = request.action === 'RUN'
    ? []
    : results.map(({ compilationError: _compilationError, ...result }) => result);
  return {
    status: 200,
    payload: {
      compilationStatus: compilationError ? 'Error' : 'Successful',
      compilerOutput: 'Executed in a dedicated Docker container with networking disabled, a read-only root filesystem, and CPU, memory, process, time, and output limits.',
      executionTime: `${(Number(process.hrtime.bigint() - startedAt) / 1e6).toFixed(1)} ms`,
      memoryUsage: 'Capped at 256 MB',
      sandboxMode: 'Isolated Docker Container',
      status,
      totalTestCases: request.action === 'RUN' ? 0 : results.length,
      passedTestCases: request.action === 'RUN' ? 0 : passedCount,
      userOutput: firstVisible?.actualOutput || '',
      expectedOutput: firstVisible?.expectedOutput || '',
      testCaseResults: publicResults
    }
  };
}

function readRequestBody(req, res) {
  return new Promise((resolve, reject) => {
    let body = '';
    let bytes = 0;
    req.setEncoding('utf8');
    req.on('data', chunk => {
      bytes += Buffer.byteLength(chunk, 'utf8');
      if (bytes > MAX_BODY_BYTES) {
        sendJson(res, 413, { error: 'Request body exceeds the 256 KB limit.' });
        req.destroy();
        reject(new Error('Request body too large.'));
        return;
      }
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        reject(new Error('Request body must contain valid JSON.'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    try {
      await new Promise((resolve, reject) => {
        const check = spawn('docker', ['image', 'inspect', RUNNER_IMAGE, '--format', '{{.Id}}'], {
          stdio: ['ignore', 'ignore', 'ignore'],
          windowsHide: true
        });
        const timer = setTimeout(() => {
          check.kill();
          reject(new Error('Docker health check timed out.'));
        }, 3000);
        check.on('error', error => {
          clearTimeout(timer);
          reject(error);
        });
        check.on('close', code => {
          clearTimeout(timer);
          if (code === 0) resolve();
          else reject(new Error('Docker daemon or CodeLab runner image is unavailable.'));
        });
      });
      sendJson(res, 200, { status: 'healthy', service: 'intelskill-codelab', isolation: 'docker' });
    } catch {
      sendJson(res, 503, { status: 'unavailable', service: 'intelskill-codelab', error: 'Docker daemon or CodeLab runner image is unavailable.' });
    }
    return;
  }

  if (req.method !== 'POST' || req.url !== '/execute') {
    sendJson(res, 404, { error: 'Not Found' });
    return;
  }

  let executionStarted = false;
  try {
    const body = await readRequestBody(req, res);
    if (activeExecutions >= MAX_CONCURRENT_EXECUTIONS) {
      sendJson(res, 429, { error: 'CodeLab is busy. Please retry in a moment.' });
      return;
    }
    activeExecutions++;
    executionStarted = true;
    const result = await handleExecute(body);
    sendJson(res, result.status, result.payload);
  } catch (error) {
    if (res.headersSent || res.destroyed) return;
    const message = error instanceof Error ? error.message : 'Sandbox execution failed.';
    const status = message.includes('Docker is not installed') ? 503 : 502;
    sendJson(res, status, { error: message });
  } finally {
    if (executionStarted) activeExecutions--;
  }
});

if (require.main === module) {
  server.listen(PORT, process.env.HOST || '127.0.0.1', () => {
    console.log(`IntelSkill CodeLab service listening on port ${PORT} (Docker runner required).`);
  });
}

module.exports = {
  buildDockerArgs,
  executeTestCase,
  handleExecute,
  server,
  validateRequest
};
