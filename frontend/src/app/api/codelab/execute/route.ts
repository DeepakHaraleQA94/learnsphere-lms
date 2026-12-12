import { NextRequest, NextResponse } from 'next/server';

const MAX_BODY_BYTES = 256 * 1024;
const MAX_SOURCE_BYTES = 128 * 1024;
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

export const runtime = 'nodejs';

function renderPreview(language: string, sourceCode: string) {
  const csp = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; font-src data:; form-action \'none\'; base-uri \'none\'">';
  const previewHtml = language === 'html'
    ? `${csp}${sourceCode}`
    : `${csp}<style>${sourceCode.replace(/<\/style/gi, '<\\/style')}</style><div class="kpi-grid"><div class="kpi-card"><div class="kpi-title">Accuracy</div><div class="kpi-val">96%</div></div><div class="kpi-card"><div class="kpi-title">Solved</div><div class="kpi-val">24</div></div><div class="kpi-card"><div class="kpi-title">Streak</div><div class="kpi-val">12d</div></div></div>`;

  return NextResponse.json({
    compilationStatus: 'Successful',
    compilerOutput: 'Preview only: HTML and CSS are rendered in a sandboxed iframe and are not executed.',
    executionTime: 'Not measured',
    sandboxMode: 'Sandboxed iframe preview',
    status: 'PREVIEW_ONLY',
    totalTestCases: 0,
    passedTestCases: 0,
    userOutput: 'Preview rendered',
    expectedOutput: '',
    previewHtml,
    testCaseResults: []
  });
}

export async function POST(request: NextRequest) {
  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: 'Unable to read CodeLab request.' }, { status: 400 });
  }

  if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'CodeLab request exceeds the 256 KB limit.' }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'CodeLab request must contain valid JSON.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'CodeLab request must be a JSON object.' }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const language = typeof payload.language === 'string' ? payload.language.toLowerCase() : '';
  const sourceCode = typeof payload.sourceCode === 'string' ? payload.sourceCode : '';
  const action = payload.action === undefined ? 'SUBMIT' : payload.action;
  const problemId = typeof payload.problemId === 'string' ? payload.problemId : '';
  const customInput = typeof payload.customInput === 'string' ? payload.customInput : '';

  if (action !== 'RUN' && action !== 'SUBMIT') {
    return NextResponse.json({ error: 'Action must be RUN or SUBMIT.' }, { status: 400 });
  }

  if (!sourceCode.trim()) {
    return NextResponse.json({ error: 'Source code cannot be empty.' }, { status: 400 });
  }
  if (Buffer.byteLength(sourceCode, 'utf8') > MAX_SOURCE_BYTES) {
    return NextResponse.json({ error: 'Source code exceeds the 128 KB limit.' }, { status: 413 });
  }

  if (language === 'html' || language === 'css') {
    return renderPreview(language, sourceCode);
  }
  if (!EXECUTABLE_LANGUAGES.has(language)) {
    return NextResponse.json({ error: `Unsupported CodeLab language: ${language || '(missing)'}.` }, { status: 400 });
  }

  const sandboxUrl = process.env.CODELAB_SANDBOX_URL;
  if (!sandboxUrl) {
    return NextResponse.json(
      { error: 'CodeLab execution is unavailable: the dedicated sandbox service is not configured.' },
      { status: 503 }
    );
  }

  let endpoint: URL;
  try {
    endpoint = new URL('/execute', sandboxUrl);
    if (endpoint.protocol !== 'http:' && endpoint.protocol !== 'https:') {
      throw new Error('Unsupported protocol');
    }
  } catch {
    return NextResponse.json({ error: 'CodeLab sandbox service URL is invalid.' }, { status: 500 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, problemId, language, sourceCode, customInput }),
      cache: 'no-store',
      signal: controller.signal
    });

    const responseText = await response.text();
    let responseBody: unknown;
    try {
      responseBody = JSON.parse(responseText);
    } catch {
      return NextResponse.json(
        { error: 'The dedicated sandbox returned an invalid response.' },
        { status: 502 }
      );
    }

    return NextResponse.json(responseBody, { status: response.status });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return NextResponse.json({ error: 'CodeLab execution timed out.' }, { status: 504 });
    }
    return NextResponse.json(
      { error: 'The dedicated CodeLab sandbox could not be reached.' },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
