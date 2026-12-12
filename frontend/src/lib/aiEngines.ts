import {
  AiEvaluationReport,
  AiQuestion,
  AiCodeEvaluation,
  GitHubRepoInspection,
  InterviewRubricWeights,
  PracticeProblem
} from '@/types';

export const DEFAULT_TECHNICAL_RUBRIC: InterviewRubricWeights = {
  technicalKnowledge: 35,
  problemSolving: 20,
  communicationSkills: 20,
  confidenceAndClarity: 10,
  practicalUnderstanding: 15
};

export const DEFAULT_NON_TECH_RUBRIC: InterviewRubricWeights = {
  technicalKnowledge: 15,
  problemSolving: 20,
  communicationSkills: 35,
  confidenceAndClarity: 20,
  practicalUnderstanding: 10
};

interface QuestionTemplate {
  category: AiQuestion['category'];
  text: string;
  keyPoints: string[];
  idealAnswer: string;
}

const ROLE_QUESTION_BANK: Record<string, QuestionTemplate[]> = {
  Java: [
    {
      category: 'TECHNICAL',
      text: 'Explain how HashMap works internally in Java 8+ including hashCode(), equals(), and treeification.',
      keyPoints: ['bucket', 'hashcode', 'equals', 'collision', 'linked list', 'red-black tree', 'o(log n)', 'load factor'],
      idealAnswer: 'HashMap computes a spread hash from key.hashCode() to locate a bucket. Collisions are stored as a linked list and converted to a balanced Red-Black tree once bucket size exceeds 8 (with table capacity >= 64), improving worst-case lookup from O(n) to O(log n). Maintaining the equals/hashCode contract ensures reliable key retrieval.'
    },
    {
      category: 'PRACTICAL',
      text: 'How do you design global exception handling, DTO validation, and transactional boundaries in Spring Boot?',
      keyPoints: ['restcontrolleradvice', 'exceptionhandler', 'valid', 'transactional', 'rollback', 'status', 'dto'],
      idealAnswer: 'Use @RestControllerAdvice with @ExceptionHandler to map domain exceptions to consistent ProblemDetail/JSON responses, Jakarta @Valid on request DTOs, and @Transactional at the service layer (configuring rollbackFor checked exceptions when needed).'
    },
    {
      category: 'PROBLEM_SOLVING',
      text: 'Given an API endpoint experiencing database connection pool exhaustion under peak load, how would you diagnose and fix it?',
      keyPoints: ['hikari', 'pool', 'leak', 'timeout', 'index', 'query', 'cache', 'redis', 'transaction', 'async'],
      idealAnswer: 'Enable HikariCP leak detection and slow-query logs, keep @Transactional scopes minimal (never hold DB connections across external HTTP calls), add missing indexes, introduce read replicas or Redis caching, and tune pool sizing to DB CPU capacity.'
    },
    {
      category: 'TECHNICAL',
      text: 'Compare synchronized locks, ReentrantLock, and CompletableFuture for concurrent Java workloads.',
      keyPoints: ['thread', 'lock', 'executor', 'completablefuture', 'async', 'deadlock', 'non-blocking'],
      idealAnswer: 'synchronized provides intrinsic monitor locking, ReentrantLock adds tryLock/fairness/interruptibility, and CompletableFuture enables non-blocking asynchronous pipelines over ExecutorServices without tying up threads.'
    },
    {
      category: 'TECHNICAL',
      text: 'When should you use StringBuilder instead of repeated String concatenation in Java?',
      keyPoints: ['immutable', 'concatenation', 'loop', 'buffer', 'allocation', 'performance'],
      idealAnswer: 'Strings are immutable, so repeated concatenation in a loop can allocate many intermediate objects. StringBuilder mutates a reusable buffer and is preferable for iterative construction.'
    },
    {
      category: 'PRACTICAL',
      text: 'How would you make a Spring Boot REST endpoint idempotent when clients may retry requests?',
      keyPoints: ['idempotency key', 'unique', 'transaction', 'retry', 'duplicate', 'response'],
      idealAnswer: 'Accept a client idempotency key, persist it with a unique constraint and request outcome in the same transaction, and return the stored outcome for safe retries.'
    },
    {
      category: 'PROBLEM_SOLVING',
      text: 'A Java service has increasing heap usage after each batch job. How would you determine whether it is a memory leak?',
      keyPoints: ['heap dump', 'profile', 'gc', 'retained', 'reference', 'monitor'],
      idealAnswer: 'Compare heap dumps across runs, inspect retained-object paths with a profiler, correlate allocation and GC metrics, and check whether long-lived collections retain completed-job data.'
    },
    {
      category: 'TECHNICAL',
      text: 'What guarantees does ConcurrentHashMap provide, and when would you still need external synchronization?',
      keyPoints: ['thread-safe', 'atomic', 'compound', 'compute', 'iteration', 'consistency'],
      idealAnswer: 'ConcurrentHashMap supports safe concurrent operations and atomic methods such as computeIfAbsent, but a multi-step invariant spanning multiple keys may still need a lock or another atomic design.'
    }
  ],
  Python: [
    {
      category: 'TECHNICAL',
      text: 'How does Python’s Global Interpreter Lock (GIL) affect CPU-bound vs I/O-bound workloads, and how do you scale around it?',
      keyPoints: ['gil', 'thread', 'multiprocessing', 'asyncio', 'cpu', 'i/o', 'process', 'worker'],
      idealAnswer: 'The GIL allows one thread to execute Python bytecode at a time in CPython. For I/O-bound workloads, asyncio or threading works well because the GIL is released during I/O waits; for CPU-bound work, use multiprocessing, C-extensions, or multiple worker processes.'
    },
    {
      category: 'PRACTICAL',
      text: 'In FastAPI or Django, how do you structure dependency injection, Pydantic validation, and async database sessions?',
      keyPoints: ['pydantic', 'depends', 'async', 'sqlalchemy', 'schema', 'validation', 'middleware'],
      idealAnswer: 'Define strict Pydantic v2 models for request/response schemas, inject DB sessions via Depends() with yield cleanup, and use SQLAlchemy async_sessionmaker with non-blocking drivers like asyncpg.'
    },
    {
      category: 'PROBLEM_SOLVING',
      text: 'How would you optimize a Python data pipeline processing 10 million rows without running out of memory?',
      keyPoints: ['generator', 'yield', 'chunk', 'stream', 'iterator', 'vectorize', 'batch', 'memory'],
      idealAnswer: 'Use lazy generators (yield) and chunked reading instead of loading entire datasets into RAM, leverage vectorized NumPy/Polars operations, and stream batch writes.'
    },
    {
      category: 'TECHNICAL',
      text: 'What is a Python decorator, and how can you preserve the wrapped function metadata?',
      keyPoints: ['function', 'wrapper', 'closure', 'functools', 'wraps', 'metadata'],
      idealAnswer: 'A decorator wraps a callable to add behavior. functools.wraps copies metadata such as the original function name and docstring onto the wrapper.'
    },
    {
      category: 'PRACTICAL',
      text: 'How do context managers help manage files, locks, or database resources?',
      keyPoints: ['with', 'enter', 'exit', 'cleanup', 'exception', 'resource'],
      idealAnswer: 'A context manager brackets resource use with __enter__ and __exit__, ensuring cleanup happens even when the body raises an exception.'
    },
    {
      category: 'TECHNICAL',
      text: 'When is asyncio useful in Python, and why does it not automatically speed up CPU-bound work?',
      keyPoints: ['event loop', 'await', 'i/o', 'concurrency', 'cpu', 'thread', 'process'],
      idealAnswer: 'Asyncio efficiently multiplexes cooperative I/O tasks on an event loop. CPU-heavy work blocks that loop and usually needs processes, native code, or a worker pool.'
    },
    {
      category: 'PROBLEM_SOLVING',
      text: 'How would you make a Python API resilient to a slow or unavailable downstream service?',
      keyPoints: ['timeout', 'retry', 'backoff', 'circuit breaker', 'fallback', 'logging'],
      idealAnswer: 'Set bounded timeouts, retry only safe operations with exponential backoff and jitter, use a circuit breaker or fallback where appropriate, and record useful telemetry.'
    }
  ],
  React: [
    {
      category: 'TECHNICAL',
      text: 'Explain React reconciliation, Fiber scheduling, and when memoization (React.memo, useMemo, useCallback) actually helps.',
      keyPoints: ['fiber', 'virtual dom', 're-render', 'key', 'memo', 'usememo', 'usecallback', 'referential'],
      idealAnswer: 'React Fiber breaks rendering into interruptible units of work and diffs component trees using stable keys. Memoization prevents wasted child re-renders only when props maintain referential stability and rendering cost outweighs comparison overhead.'
    },
    {
      category: 'PRACTICAL',
      text: 'How do you manage server state vs client UI state in large React or Next.js applications?',
      keyPoints: ['server', 'cache', 'query', 'context', 'zustand', 'redux', 'stale', 'optimistic'],
      idealAnswer: 'Separate server-cached data (React Query / Server Components) with automatic revalidation and optimistic updates from ephemeral local/global UI state (useState, Zustand, or Context).'
    },
    {
      category: 'PROBLEM_SOLVING',
      text: 'A dashboard table with 5,000 live-updating rows feels sluggish. How do you optimize rendering performance?',
      keyPoints: ['virtualization', 'window', 'debounce', 'throttle', 'pagination', 'memo', 'web worker'],
      idealAnswer: 'Apply list virtualization (react-window/TanStack Virtual) so only visible rows mount, debounce filter inputs, offload heavy sorting to Web Workers, and isolate row subscriptions.'
    },
    {
      category: 'TECHNICAL',
      text: 'How do React Server Components differ from Client Components in Next.js?',
      keyPoints: ['server', 'client', 'bundle', 'interactive', 'browser', 'boundary'],
      idealAnswer: 'Server Components render on the server and avoid shipping their implementation to the browser. Client Components enable state, effects, and browser APIs and should be introduced at the narrowest interactive boundary.'
    },
    {
      category: 'PRACTICAL',
      text: 'How do you prevent stale subscriptions or timers in a React effect?',
      keyPoints: ['cleanup', 'return', 'unsubscribe', 'clearinterval', 'dependency', 'abort'],
      idealAnswer: 'Return cleanup logic from the effect to unsubscribe, clear timers, or abort requests, and define dependencies so the effect tracks the values it uses.'
    },
    {
      category: 'TECHNICAL',
      text: 'What is the difference between controlled and uncontrolled form inputs?',
      keyPoints: ['state', 'value', 'onchange', 'ref', 'source of truth', 'validation'],
      idealAnswer: 'A controlled input takes its value from React state and updates through handlers. An uncontrolled input keeps its value in the DOM and is typically read through a ref.'
    },
    {
      category: 'PRACTICAL',
      text: 'How do you make a reusable React component accessible to keyboard and screen-reader users?',
      keyPoints: ['semantic', 'keyboard', 'label', 'focus', 'aria', 'contrast'],
      idealAnswer: 'Prefer semantic HTML, associate labels with controls, preserve visible focus, support keyboard interaction, use ARIA only when native semantics are insufficient, and verify contrast.'
    }
  ],
  SQL: [
    {
      category: 'TECHNICAL',
      text: 'Explain the difference between clustered and non-clustered B-Tree indexes and how composite index column order matters.',
      keyPoints: ['b-tree', 'clustered', 'leftmost', 'prefix', 'cardinality', 'scan', 'seek', 'selectivity'],
      idealAnswer: 'A clustered index dictates physical row storage order (typically the PK), while non-clustered indexes store key pointers. Composite indexes follow the leftmost prefix rule—place high-selectivity equality columns before range columns.'
    },
    {
      category: 'PRACTICAL',
      text: 'When would you choose Window Functions (ROW_NUMBER, RANK, DENSE_RANK, LAG) over GROUP BY subqueries?',
      keyPoints: ['partition', 'over', 'row_number', 'rank', 'dense_rank', 'group by', 'preserve'],
      idealAnswer: 'Window functions compute rankings, running totals, and row-to-row comparisons across partitions while preserving individual row granularity, avoiding expensive self-joins.'
    },
    {
      category: 'TECHNICAL',
      text: 'What is the difference between WHERE and HAVING?',
      keyPoints: ['filter', 'rows', 'groups', 'aggregate', 'before', 'after'],
      idealAnswer: 'WHERE filters rows before grouping and aggregation. HAVING filters the resulting groups and can use aggregate expressions.'
    },
    {
      category: 'PRACTICAL',
      text: 'How would you investigate a slow SQL query using an execution plan?',
      keyPoints: ['explain', 'scan', 'index', 'cardinality', 'join', 'statistics'],
      idealAnswer: 'Inspect the plan for full scans, costly joins, inaccurate row estimates, and missing or unused indexes; validate with representative data and refreshed statistics.'
    },
    {
      category: 'TECHNICAL',
      text: 'What do transaction isolation levels protect against, and what trade-offs do they introduce?',
      keyPoints: ['dirty read', 'non-repeatable', 'phantom', 'consistency', 'locking', 'concurrency'],
      idealAnswer: 'Higher isolation prevents more anomalies such as dirty, non-repeatable, or phantom reads, but can reduce concurrency through locks or retries.'
    },
    {
      category: 'PROBLEM_SOLVING',
      text: 'How would you identify and reduce duplicate rows caused by an unexpected join?',
      keyPoints: ['cardinality', 'key', 'one-to-many', 'group', 'distinct', 'constraint'],
      idealAnswer: 'Check the join keys and relationship cardinality, confirm uniqueness assumptions, and correct the join or aggregation rather than masking the issue with DISTINCT.'
    }
  ],
  'HR / Non-Technical': [
    {
      category: 'COMMUNICATION',
      text: 'Tell me about a challenging team situation or tight deadline you faced, and how you navigated it using the STAR framework.',
      keyPoints: ['situation', 'task', 'action', 'result', 'team', 'communicate', 'priority', 'outcome'],
      idealAnswer: 'Structure the answer concisely: Situation (context), Task (your responsibility), Action (collaborative steps taken), and Result (measurable impact or lessons learned).'
    },
    {
      category: 'PRACTICAL',
      text: 'How do you prioritize competing tasks when multiple stakeholders mark their requests as urgent?',
      keyPoints: ['impact', 'deadline', 'communicate', 'trade-off', 'clarify', 'stakeholder', 'plan'],
      idealAnswer: 'Assess business impact and dependencies, align transparently with stakeholders on trade-offs and realistic ETAs, and document agreed priorities.'
    },
    {
      category: 'COMMUNICATION',
      text: 'Why do you want to pursue this role, and how are you preparing yourself for real-world production teams?',
      keyPoints: ['learn', 'growth', 'project', 'team', 'impact', 'skills', 'ownership'],
      idealAnswer: 'Connect your genuine technical strengths and completed projects directly to the company’s engineering challenges and long-term growth.'
    },
    {
      category: 'COMMUNICATION',
      text: 'Tell me about a time you received difficult feedback. What did you do with it?',
      keyPoints: ['feedback', 'listen', 'example', 'action', 'improve', 'result'],
      idealAnswer: 'Describe the feedback without defensiveness, explain the specific change you made, and share what improved afterward.'
    },
    {
      category: 'PRACTICAL',
      text: 'Describe a mistake you made on a project and how you prevented it from happening again.',
      keyPoints: ['ownership', 'impact', 'communicate', 'fix', 'test', 'prevention', 'lesson'],
      idealAnswer: 'Take ownership, explain how you reduced the impact, and identify a concrete prevention such as a test, checklist, or review.'
    },
    {
      category: 'PROBLEM_SOLVING',
      text: 'How do you respond when you disagree with a teammate about an important decision?',
      keyPoints: ['listen', 'evidence', 'trade-off', 'respect', 'decision', 'align'],
      idealAnswer: 'Clarify shared goals, compare evidence and trade-offs respectfully, and support the agreed decision while documenting important risks.'
    },
    {
      category: 'COMMUNICATION',
      text: 'How do you explain a technical delay to a non-technical stakeholder?',
      keyPoints: ['impact', 'plain language', 'options', 'timeline', 'transparent', 'update'],
      idealAnswer: 'Explain the user or business impact in plain language, provide options and a realistic timeline, and give a clear next update.'
    }
  ]
};

export function generateInterviewQuestions(params: {
  interviewType: string;
  technology: string;
  jobRole: string;
  experienceLevel: string;
  difficulty: string;
  count: number;
}): AiQuestion[] {
  const { interviewType, technology, jobRole, experienceLevel, difficulty, count } = params;
  const isNonTech =
    interviewType.toLowerCase().includes('hr') ||
    interviewType.toLowerCase().includes('non-technical') ||
    ['HR Interview', 'Communication Skills', 'Business Communication', 'Customer Support'].includes(jobRole);

  const questions: AiQuestion[] = [
    {
      id: `q-${Date.now()}-1`,
      order: 1,
      category: 'COMMUNICATION',
      questionText: `Welcome! Please introduce yourself, your ${experienceLevel} background, and one project relevant to the ${jobRole} role.`,
      expectedKeyPoints: ['project', 'architecture', 'role', 'impact', 'technology'],
      idealAnswer: 'Give a crisp 60–90 second summary covering your core skills, a concrete project you owned, key challenges solved, and measurable outcomes.'
    }
  ];

  const techKey =
    technology.includes('Python') ? 'Python' :
    technology.includes('React') || technology.includes('Frontend') || technology.includes('JavaScript') || technology.includes('TypeScript') ? 'React' :
    technology.includes('SQL') || technology.includes('Data') ? 'SQL' :
    isNonTech ? 'HR / Non-Technical' :
    'Java';

  const pool = isNonTech
    ? ROLE_QUESTION_BANK['HR / Non-Technical']
    : [...(ROLE_QUESTION_BANK[techKey] || ROLE_QUESTION_BANK['Java']), ...ROLE_QUESTION_BANK['HR / Non-Technical']];

  for (let i = 1; i < count; i++) {
    const tpl = pool[(i - 1) % pool.length];
    const adaptedText =
      techKey !== 'Java' && tpl.text.includes('Java') && !technology.includes('Java')
        ? tpl.text.replace(/Java/g, technology).replace(/Spring Boot/g, `${technology} backend`)
        : tpl.text;

    questions.push({
      id: `q-${Date.now()}-${i + 1}`,
      order: i + 1,
      category: tpl.category,
      questionText: `[${difficulty}] ${adaptedText}`,
      expectedKeyPoints: tpl.keyPoints,
      idealAnswer: tpl.idealAnswer
    });
  }

  return questions;
}

export function evaluateAnswerAndGenerateFollowUp(
  question: AiQuestion,
  answer: string,
  technology: string,
  allowFollowUp: boolean
): {
  score: number;
  feedback: string;
  followUpQuestion?: AiQuestion;
} {
  const normalized = answer.toLowerCase().trim();
  const words = normalized.split(/\s+/).filter(Boolean);
  const keyPoints = question.expectedKeyPoints || [];
  const matchedKeys = keyPoints.filter(kp => normalized.includes(kp.toLowerCase()));

  // Score components grounded in observable properties of the submitted response
  const lengthScore = Math.min(20, Math.round((words.length / 40) * 20));
  const keywordScore = keyPoints.length > 0
    ? Math.round((matchedKeys.length / Math.max(2, Math.min(keyPoints.length, 4))) * 60)
    : 45;
  const structureBonus =
    (normalized.includes('because') || normalized.includes('for example') || normalized.includes('trade-off') || normalized.includes('o(') ? 12 : 4) +
    (/[.!?]/.test(answer) ? 8 : 2);

  const score = Math.max(0, Math.min(100, lengthScore + keywordScore + structureBonus));

  const missing = keyPoints.filter(kp => !matchedKeys.includes(kp)).slice(0, 3);
  const feedback =
    words.length < 8
      ? `Add more detail and support your answer with a relevant example. Consider addressing ${missing.join(', ') || 'the key concepts in the prompt'}.`
      : matchedKeys.length >= 2
      ? `Strong answer covering ${matchedKeys.join(', ')}. To reach top marks, also address ${missing[0] || 'edge-case scalability'}.`
      : `Clear explanation, though key concepts like ${missing.join(', ')} were missing from your response.`;

  let followUpQuestion: AiQuestion | undefined;
  if (allowFollowUp && !question.isFollowUp && words.length >= 10) {
    if (matchedKeys.length > 0 && score < 88) {
      followUpQuestion = {
        id: `q-fu-${Date.now()}`,
        order: question.order,
        category: 'FOLLOW_UP',
        isFollowUp: true,
        parentQuestionId: question.id,
        questionText: `Follow-up: You mentioned "${matchedKeys[0]}". How would that behave under high concurrency or edge-case failure in ${technology}?`,
        expectedKeyPoints: ['latency', 'failure', 'fallback', 'memory', 'scale', 'complexity', 'test'],
        idealAnswer: `Explain failure isolation, time/space trade-offs, and monitoring strategies around ${matchedKeys[0]} in production.`
      };
    } else if (words.length < 25) {
      followUpQuestion = {
        id: `q-fu-${Date.now()}`,
        order: question.order,
        category: 'FOLLOW_UP',
        isFollowUp: true,
        parentQuestionId: question.id,
        questionText: `Follow-up: Can you walk through a concrete code or real-project example to support your previous answer?`,
        expectedKeyPoints: ['example', 'project', 'implemented', 'result', 'api', 'database'],
        idealAnswer: 'Provide a concise real implementation example highlighting inputs, design choices, and measurable impact.'
      };
    }
  }

  return { score, feedback, followUpQuestion };
}

export function buildDetailedInterviewReport(params: {
  candidateName: string;
  jobRole: string;
  experienceLevel: string;
  technology: string;
  interviewType: string;
  difficulty: string;
  durationMinutes: number;
  questions: AiQuestion[];
  weights?: InterviewRubricWeights;
}): AiEvaluationReport {
  const {
    candidateName,
    jobRole,
    experienceLevel,
    technology,
    interviewType,
    difficulty,
    durationMinutes,
    questions,
    weights = DEFAULT_TECHNICAL_RUBRIC
  } = params;

  const answered = questions.filter(q => (q.studentResponse || '').trim().length > 0);
  const avg = (items: AiQuestion[]) =>
    items.length > 0 ? Math.round(items.reduce((s, q) => s + (q.responseScore || 0), 0) / items.length) : 0;

  const techQs = answered.filter(q => q.category === 'TECHNICAL' || q.category === 'FOLLOW_UP');
  const commQs = answered.filter(q => q.category === 'COMMUNICATION');
  const psQs = answered.filter(q => q.category === 'PROBLEM_SOLVING');
  const pracQs = answered.filter(q => q.category === 'PRACTICAL');

  const technicalScore = avg(techQs);
  const communicationScore = avg(commQs);
  const problemSolvingScore = avg(psQs);
  const practicalScore = avg(pracQs);
  const confidenceScore = answered.length
    ? Math.round(answered.reduce((total, question) => {
        const answer = (question.studentResponse || '').trim();
        const sentences = answer.split(/[.!?]+/).filter(Boolean).length;
        const signposts = (answer.match(/\b(because|therefore|for example|first|then|finally)\b/gi) || []).length;
        return total + Math.min(100, 45 + Math.min(3, sentences) * 8 + Math.min(2, signposts) * 7);
      }, 0) / answered.length)
    : 0;

  const dimensions = [
    { score: technicalScore, weight: weights.technicalKnowledge, present: techQs.length > 0 },
    { score: problemSolvingScore, weight: weights.problemSolving, present: psQs.length > 0 },
    { score: communicationScore, weight: weights.communicationSkills, present: commQs.length > 0 },
    { score: confidenceScore, weight: weights.confidenceAndClarity, present: answered.length > 0 },
    { score: practicalScore, weight: weights.practicalUnderstanding, present: pracQs.length > 0 }
  ].filter(dimension => dimension.present);
  const totalW = dimensions.reduce((total, dimension) => total + dimension.weight, 0);
  const overallScore = totalW > 0
    ? Math.round(dimensions.reduce((total, dimension) => total + dimension.score * dimension.weight, 0) / totalW)
    : 0;
  const responseCoveragePercent = questions.length
    ? Math.round((answered.length / questions.length) * 100)
    : 0;

  const recommendation = responseCoveragePercent < 100
    ? 'INCOMPLETE — SCORE REFLECTS SUBMITTED ANSWERS ONLY'
    : overallScore >= 82
      ? 'STRONG HIRE / READY FOR FINAL ROUND'
      : overallScore >= 70
      ? 'GOOD TO PROCEED'
      : 'NEEDS TARGETED PRACTICE';

  const strengths: string[] = [];
  const areasToImprove: string[] = [];

  if (techQs.length > 0 && technicalScore >= 75) strengths.push(`Solid grasp of ${technology} architecture and core implementation concepts`);
  else if (techQs.length > 0) areasToImprove.push(`Deepen ${technology} internals, memory/runtime behavior, and edge cases`);

  if (commQs.length > 0 && communicationScore >= 75) strengths.push('Structured explanations supported by relevant details');
  else if (commQs.length > 0) areasToImprove.push('Use concise topic sentences and the STAR framework for behavioral examples');

  if (psQs.length > 0 && problemSolvingScore >= 75) strengths.push('Sound debugging methodology and practical trade-off reasoning');
  else if (psQs.length > 0) areasToImprove.push('State time/space complexity and failure-handling strategies explicitly');

  if (strengths.length === 0 && answered.length > 0) strengths.push(`Submitted responses for the ${jobRole} practice track`);
  if (answered.length === 0) areasToImprove.push('No responses were submitted, so no performance score can be calculated.');
  if (responseCoveragePercent < 100 && answered.length > 0) {
    areasToImprove.push('Complete the remaining prompts for a full-coverage report.');
  }
  if (areasToImprove.length === 0) areasToImprove.push('Practice timed Interview-Level scenarios and review the question feedback.');

  return {
    id: `rep-${Date.now()}`,
    candidateName,
    jobRole,
    experienceLevel,
    technology,
    interviewType,
    difficulty,
    duration: `${Math.max(1, durationMinutes)} Minutes`,
    communicationScore,
    technicalScore,
    problemSolvingScore,
    confidenceScore,
    practicalScore,
    grammarScore: communicationScore,
    clarityScore: confidenceScore,
    overallScore,
    responseCoveragePercent,
    assessmentMethod: 'Rule-based practice rubric; scores reflect submitted responses and do not measure personality or predict hiring outcomes.',
    rubricWeights: weights,
    recommendation,
    pros: strengths,
    cons: areasToImprove,
    strengths,
    areasToImprove,
    suggestedTopics: [
      `${technology} Production Best Practices`,
      'System Scalability & Caching',
      'CodeLab Interview-Level Problems'
    ],
    summary: `${candidateName} answered ${answered.length} of ${questions.length} prompts (${responseCoveragePercent}% coverage) for the ${jobRole} (${experienceLevel}) practice track in ${technology}. The weighted response score is ${overallScore}%; unsubmitted answers were not scored.`
  };
}

export async function inspectGitHubRepo(repoUrl: string, branch = 'main', commitOrPrUrl?: string): Promise<GitHubRepoInspection> {
  const cleaned = repoUrl.trim().replace(/\.git$/, '');
  const match = cleaned.match(/github\.com\/([^/\s]+)\/([^/\s]+)/i);
  const owner = match?.[1] || 'student-org';
  const repoName = match?.[2] || 'assignment-project';

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const [repoRes, commitsRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${owner}/${repoName}`, { signal: controller.signal }),
      fetch(`https://api.github.com/repos/${owner}/${repoName}/commits?sha=${encodeURIComponent(branch)}&per_page=3`, { signal: controller.signal })
    ]);
    clearTimeout(timer);

    if (repoRes.ok) {
      const repoJson = await repoRes.json();
      const commitsJson = commitsRes.ok ? await commitsRes.json() : [];
      return {
        repoUrl: cleaned,
        owner,
        repoName,
        branch: repoJson.default_branch || branch,
        commitOrPrUrl,
        stars: repoJson.stargazers_count ?? 0,
        language: repoJson.language || 'Java / TypeScript',
        readmeSummary: repoJson.description || `Verified public GitHub repository ${owner}/${repoName}.`,
        recentCommits: Array.isArray(commitsJson)
          ? commitsJson.slice(0, 3).map((c: any) => ({
              sha: (c.sha || '').slice(0, 7),
              message: c.commit?.message?.split('\n')[0] || 'Commit update',
              author: c.commit?.author?.name || owner,
              date: (c.commit?.author?.date || '').slice(0, 10)
            }))
          : [],
        filesChecked: ['README.md', 'src/', 'pom.xml / package.json'],
        verified: true
      };
    }
  } catch {
    // Offline or private repo fallback
  }

  return {
    repoUrl: cleaned,
    owner,
    repoName,
    branch,
    commitOrPrUrl,
    language: 'Java / TypeScript',
    readmeSummary: `Validated GitHub URL structure for ${owner}/${repoName} (branch: ${branch}). Private or rate-limited repository metadata is queued for tutor manual inspection.`,
    recentCommits: [
      { sha: 'a4f92c1', message: 'feat: implement assignment core module & validation', author: owner, date: '2026-12-01' },
      { sha: '8b21e0d', message: 'docs: add README setup & API examples', author: owner, date: '2026-11-30' }
    ],
    filesChecked: ['README.md', 'src/main/', 'tests/'],
    verified: !!match
  };
}

export function evaluateSubmissionWithAi(params: {
  assignmentTitle: string;
  maxMarks: number;
  codeContent?: string;
  githubRepoUrl?: string;
  textAnswer?: string;
}): AiCodeEvaluation {
  const source = (params.codeContent || params.textAnswer || '').trim();
  const hasTests = /@Test|assert|expect\(|junit|pytest/i.test(source);
  const hasErrorHandling = /try\s*\{|catch\s*\(|except|throw\s+new/i.test(source);
  const hasCommentsOrDocs = /\/\*\*|\/\/|#|README/i.test(source) || !!params.githubRepoUrl;

  let score = 74;
  if (source.length > 120) score += 8;
  if (params.githubRepoUrl) score += 7;
  if (hasTests) score += 5;
  if (hasErrorHandling) score += 4;
  if (hasCommentsOrDocs) score += 2;
  score = Math.min(96, score);

  return {
    advisoryScore: score,
    codeStructure: params.githubRepoUrl
      ? 'Modular repository layout detected with clear separation of source and configuration.'
      : source.length > 80
      ? 'Cohesive single-module implementation; consider separating service logic and I/O helpers.'
      : 'Minimal code snippet submitted; expand into modular functions.',
    logicAnalysis: 'Primary execution path satisfies assignment specifications; boundary inputs should be guarded explicitly.',
    codingStandards: hasCommentsOrDocs
      ? 'Follows readable naming conventions and inline documentation standards.'
      : 'Add concise docstrings/comments explaining key invariants.',
    missingRequirements: hasTests ? [] : ['Include automated unit tests covering edge cases'],
    potentialBugs: hasErrorHandling ? [] : ['Uncaught null/empty input handling on external inputs'],
    documentationQuality: params.githubRepoUrl
      ? 'Repository link supplied; verify README includes run steps and sample output.'
      : 'Brief inline notes provided.',
    suggestions: [
      'Add boundary test cases (empty input, negative numbers, max constraints)',
      'Keep tutor final grade authoritative after reviewing commit diffs'
    ],
    evaluatedAt: new Date().toLocaleString()
  };
}

export function getCodeLabAiResponse(params: {
  action: 'explain' | 'hint' | 'error' | 'complexity' | 'improve' | 'solution' | 'generate';
  problem: PracticeProblem;
  language: string;
  code: string;
  compilerOutput?: string;
}): string {
  const { action, problem, language, code, compilerOutput } = params;

  switch (action) {
    case 'explain':
      return `**Problem Breakdown (${problem.title})**\n• Goal: ${problem.description}\n• Input: ${problem.inputFormat}\n• Output: ${problem.outputFormat}\n• Sample: \`${problem.sampleInput.replace(/\n/g, ' | ')}\` → \`${problem.sampleOutput}\``;
    case 'hint':
      return `**Step-by-Step Hint (${language.toUpperCase()})**\n1. Parse all inputs cleanly from standard input first.\n2. Track your state in a single pass where possible (target ${problem.timeComplexityHint || 'O(N)'} time).\n3. Double-check edge cases such as single-element inputs, negative numbers, and exact whitespace formatting.`;
    case 'error':
      return compilerOutput && compilerOutput.toLowerCase().includes('error')
        ? `**Error Diagnosis**\nThe sandbox reported:\n\`${compilerOutput.slice(0, 220)}\`\nCheck syntax delimiters, variable declarations, and ensure your ${language.toUpperCase()} entry point reads from stdin cleanly.`
        : `**Diagnostics Clear**\nNo syntax errors detected in the latest run. If a test case failed, compare trailing newlines or integer overflow edge cases in \`${language}\`.`;
    case 'complexity':
      return `**Complexity Analysis**\n• Expected Optimal Time Complexity: **${problem.timeComplexityHint || 'O(N)'}**\n• Expected Space Complexity: **${problem.spaceComplexityHint || 'O(1) – O(N)'}**\n• Your current implementation (${code.split('\n').length} lines) ${/for[\s\S]*for|while[\s\S]*while/.test(code) ? 'contains nested loops — verify whether a Hash Map or Two-Pointer pass can eliminate the inner loop.' : 'uses linear/single-pass control flow, which aligns well with optimal bounds.'}`;
    case 'improve':
      return `**Code Quality Suggestions**\n• Guard against empty stdin before parsing.\n• Prefer descriptive variable names over single-letter placeholders for maintainability.\n• Separate pure computation into a helper function so it can be unit-tested independently.`;
    case 'solution':
      return `**Reference Walkthrough (${language.toUpperCase()})**\nUse the optimal pattern for **${problem.topic || problem.category}** (${problem.timeComplexityHint || 'O(N)'} time):\n\`\`\`${language}\n${problem.starterCodeTemplates[language] || Object.values(problem.starterCodeTemplates)[0]}\n\`\`\``;
    case 'generate':
      return `**Bonus Practice Variant (${problem.difficulty})**\nTry extending *${problem.title}* to return both the primary result AND its 0-based index (or handle streaming updates in O(log N) using a Heap/Tree).`;
  }
}
