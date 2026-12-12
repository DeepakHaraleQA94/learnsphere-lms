'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const MAX_OUTPUT_BYTES = 64 * 1024;
const COMPILE_TIMEOUT_MS = 5000;
const PROGRAM_TIMEOUT_MS = 2500;
const WORKSPACE = '/tmp';

function runCommand(command, args, input, timeout, stage) {
  const result = spawnSync(command, args, {
    cwd: WORKSPACE,
    env: process.env,
    encoding: 'utf8',
    input,
    maxBuffer: MAX_OUTPUT_BYTES,
    timeout,
    windowsHide: true
  });

  if (result.error) {
    return {
      ok: false,
      stage,
      error: result.error.code === 'ETIMEDOUT'
        ? `${stage} exceeded its time limit.`
        : result.error.message,
      stderr: result.stderr || ''
    };
  }
  if (result.status !== 0) {
    return {
      ok: false,
      stage,
      error: (result.stderr || result.stdout || `${stage} exited with code ${result.status}`).trim(),
      stderr: result.stderr || ''
    };
  }
  return { ok: true, stdout: result.stdout || '', stderr: result.stderr || '' };
}

function prepareSqlDatabase(query, input) {
  const python = String.raw`
import re
import sqlite3
import sys

input_text = sys.stdin.read()
rows = [(int(row_id), int(salary)) for row_id, salary in re.findall(r'(\d+)\s*:\s*(-?\d+)', input_text)]
connection = sqlite3.connect(':memory:')
connection.execute('CREATE TABLE Employee (id INTEGER NOT NULL, salary INTEGER NOT NULL)')
connection.executemany('INSERT INTO Employee (id, salary) VALUES (?, ?)', rows)

def authorize(action, arg1, arg2, database, source):
    allowed = {
        sqlite3.SQLITE_SELECT,
        sqlite3.SQLITE_READ,
        sqlite3.SQLITE_FUNCTION,
        sqlite3.SQLITE_RECURSIVE,
    }
    return sqlite3.SQLITE_OK if action in allowed else sqlite3.SQLITE_DENY

connection.set_authorizer(authorize)
try:
    cursor = connection.execute(sys.argv[1])
    output = []
    for row in cursor.fetchall():
        output.append(' '.join('null' if value is None else str(value) for value in row))
    sys.stdout.write('\n'.join(output))
except sqlite3.Error as error:
    sys.stderr.write(str(error))
    sys.exit(1)
finally:
    connection.close()
`;
  return runCommand('python3', ['-c', python, query], input, PROGRAM_TIMEOUT_MS, 'SQL');
}

function runSource(payload) {
  const extension = payload.language === 'cpp' ? 'cpp' : payload.language;
  const sourcePath = path.join(WORKSPACE, `Main.${extension === 'javascript' ? 'js' : extension}`);
  const source = payload.sourceCode.replace(/^\uFEFF/, '');

  try {
    fs.writeFileSync(sourcePath, source, { encoding: 'utf8', mode: 0o600 });
  } catch (error) {
    return { ok: false, stage: 'Setup', error: error.message, stdout: '' };
  }

  if (payload.language === 'sql') {
    const result = prepareSqlDatabase(source, payload.input);
    return { ...result, stdout: result.stdout || '' };
  }

  if (payload.language === 'typescript') {
    let typescript;
    try {
      typescript = require('typescript');
    } catch {
      return { ok: false, stage: 'TypeScript', error: 'The TypeScript compiler is missing from the runner image.', stdout: '' };
    }
    const transpiled = typescript.transpileModule(source, {
      fileName: 'Main.ts',
      reportDiagnostics: true,
      compilerOptions: {
        target: typescript.ScriptTarget.ES2022,
        module: typescript.ModuleKind.CommonJS,
        esModuleInterop: true
      }
    });
    const diagnostics = (transpiled.diagnostics || [])
      .filter(diagnostic => diagnostic.category === typescript.DiagnosticCategory.Error);
    if (diagnostics.length) {
      return {
        ok: false,
        stage: 'TypeScript compilation',
        error: diagnostics.map(diagnostic => typescript.flattenDiagnosticMessageText(diagnostic.messageText, '\n')).join('\n'),
        stdout: ''
      };
    }
    const jsPath = path.join(WORKSPACE, 'Main.js');
    fs.writeFileSync(jsPath, transpiled.outputText, { encoding: 'utf8', mode: 0o600 });
    return runCommand('node', [jsPath], payload.input, PROGRAM_TIMEOUT_MS, 'JavaScript runtime');
  }

  if (payload.language === 'javascript') {
    return runCommand('node', [sourcePath], payload.input, PROGRAM_TIMEOUT_MS, 'JavaScript runtime');
  }

  if (payload.language === 'python') {
    return runCommand('python3', [sourcePath], payload.input, PROGRAM_TIMEOUT_MS, 'Python runtime');
  }

  if (payload.language === 'php') {
    return runCommand('php', [
      '-d',
      'disable_functions=exec,shell_exec,system,passthru,proc_open,popen,pcntl_exec,putenv,dl,fsockopen,pfsockopen,curl_init,socket_create',
      sourcePath
    ], payload.input, PROGRAM_TIMEOUT_MS, 'PHP runtime');
  }

  if (payload.language === 'java') {
    const compiled = runCommand('javac', ['-J-Xmx96m', sourcePath], '', COMPILE_TIMEOUT_MS, 'Java compilation');
    if (!compiled.ok) return { ...compiled, stdout: '' };
    return runCommand('java', ['-Xmx96m', '-XX:MaxMetaspaceSize=96m', '-cp', WORKSPACE, 'Main'], payload.input, PROGRAM_TIMEOUT_MS, 'Java runtime');
  }

  const isCpp = payload.language === 'cpp';
  const binaryPath = path.join(WORKSPACE, 'program');
  const compiler = isCpp ? 'g++' : 'gcc';
  const standard = isCpp ? '-std=c++17' : '-std=c17';
  const compiled = runCommand(compiler, [standard, '-O1', sourcePath, '-o', binaryPath], '', COMPILE_TIMEOUT_MS, `${compiler} compilation`);
  if (!compiled.ok) return { ...compiled, stdout: '' };
  return runCommand(binaryPath, [], payload.input, PROGRAM_TIMEOUT_MS, `${payload.language.toUpperCase()} runtime`);
}

function main() {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', chunk => {
    raw += chunk;
    if (Buffer.byteLength(raw, 'utf8') > 256 * 1024) {
      process.stdout.write(JSON.stringify({ ok: false, stage: 'Setup', error: 'Runner request exceeded the input limit.', stdout: '' }));
      process.exitCode = 1;
    }
  });
  process.stdin.on('end', () => {
    if (process.exitCode === 1) return;
    try {
      const payload = JSON.parse(raw);
      if (typeof payload.sourceCode !== 'string' || typeof payload.input !== 'string') {
        throw new Error('Runner payload is invalid.');
      }
      const result = runSource(payload);
      process.stdout.write(JSON.stringify({ ...result, stdout: result.stdout || '' }));
    } catch (error) {
      process.stdout.write(JSON.stringify({
        ok: false,
        stage: 'Setup',
        error: error instanceof Error ? error.message : 'Runner failed.',
        stdout: ''
      }));
      process.exitCode = 1;
    }
  });
}

if (require.main === module) main();

module.exports = { runSource };
