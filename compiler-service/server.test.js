'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { buildDockerArgs, executeTestCase, handleExecute, validateRequest } = require('./server');

test('execution requests reject unsupported languages and oversized source', () => {
  assert.match(validateRequest({ language: 'ruby', sourceCode: 'puts 1' }).error, /Unsupported executable language/);
  assert.match(validateRequest({ language: 'javascript', sourceCode: '' }).error, /cannot be empty/);
  assert.match(validateRequest({
    language: 'javascript',
    sourceCode: 'x'.repeat(128 * 1024 + 1)
  }).error, /128 KB/);
});

test('submission test cases come from the server problem bank, not the request', () => {
  const validation = validateRequest({
    action: 'SUBMIT',
    problemId: 'prob-java-01',
    language: 'java',
    sourceCode: 'class Main {}',
    testCases: [{ id: 'forged', input: '', expectedOutput: 'forged', isHidden: false }]
  });

  assert.equal(validation.error, undefined);
  assert.equal(validation.value.testCases.length, 7);
  assert.equal(validation.value.testCases[0].id, 'tc-1');
  assert.equal(validation.value.testCases.at(-1).isHidden, true);
  assert.equal(validateRequest({
    action: 'SUBMIT',
    problemId: 'not-a-problem',
    language: 'java',
    sourceCode: 'class Main {}'
  }).status, 404);
});

test('run action only executes caller input and does not grade against a client case', () => {
  const validation = validateRequest({
    action: 'RUN',
    problemId: 'custom-problem',
    language: 'java',
    sourceCode: 'class Main {}',
    customInput: 'my input',
    testCases: [{ id: 'forged', input: 'other input', expectedOutput: 'forged' }]
  });

  assert.equal(validation.error, undefined);
  assert.deepEqual(validation.value.testCases, [
    { id: 'custom', input: 'my input', expectedOutput: '', isHidden: false }
  ]);
  assert.match(validateRequest({
    action: 'RUN',
    problemId: 'prob-java-01',
    language: 'java',
    sourceCode: 'class Main {}',
    customInput: 'x'.repeat(64 * 1024 + 1)
  }).error, /64 KB/);
});

test('submission grading uses server cases and keeps hidden case details private', async () => {
  const result = await handleExecute({
    action: 'SUBMIT',
    problemId: 'prob-java-01',
    language: 'java',
    sourceCode: 'class Main {}',
    testCases: [{ id: 'forged', input: '', expectedOutput: '40' }]
  }, async () => ({
    code: 0,
    stdout: JSON.stringify({ ok: true, stdout: '40' }),
    stderr: '',
    elapsedMs: 1
  }));

  assert.equal(result.status, 200);
  assert.equal(result.payload.totalTestCases, 7);
  assert.equal(result.payload.passedTestCases, 1);
  assert.equal(result.payload.status, 'FAILED');
  assert.equal(result.payload.testCaseResults.at(-1).isHidden, true);
  assert.equal('expectedOutput' in result.payload.testCaseResults.at(-1), false);
  assert.equal('actualOutput' in result.payload.testCaseResults.at(-1), false);
});

test('run action reports execution without claiming a judged submission', async () => {
  const result = await handleExecute({
    action: 'RUN',
    problemId: 'custom-problem',
    language: 'java',
    sourceCode: 'class Main {}',
    customInput: 'custom'
  }, async () => ({
    code: 0,
    stdout: JSON.stringify({ ok: true, stdout: 'custom output' }),
    stderr: '',
    elapsedMs: 1
  }));

  assert.equal(result.payload.status, 'EXECUTED');
  assert.equal(result.payload.userOutput, 'custom output');
  assert.equal(result.payload.totalTestCases, 0);
  assert.deepEqual(result.payload.testCaseResults, []);
});

test('Docker runner is isolated from host networking, filesystem, and privileges', () => {
  const args = buildDockerArgs('sandbox.cid');
  assert.ok(args.includes('--network=none'));
  assert.ok(args.includes('--read-only'));
  assert.ok(args.includes('--cap-drop=ALL'));
  assert.ok(args.includes('--security-opt=no-new-privileges'));
  assert.ok(args.includes('--pids-limit=64'));
  assert.ok(args.includes('--memory=256m'));
  assert.equal(args.some(arg => arg.startsWith('--mount') || arg === '--privileged'), false);
});

test('hidden test case results omit input, expected output, and student output', async () => {
  const result = await executeTestCase(
    { language: 'javascript', sourceCode: 'console.log(42)' },
    { id: 'hidden-1', input: 'private input', expectedOutput: '42', isHidden: true },
    async () => ({
      code: 0,
      stdout: JSON.stringify({ ok: true, stdout: '42' }),
      stderr: '',
      elapsedMs: 1
    })
  );

  assert.deepEqual(result, {
    testCaseId: 'hidden-1',
    passed: true,
    isHidden: true,
    executionTime: '1.0 ms'
  });
});
