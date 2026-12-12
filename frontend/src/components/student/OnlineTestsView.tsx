'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useLMS } from '@/lib/store';
import { TestResult, OnlineTest } from '@/types';
import { getLocalDateString } from '@/lib/dateUtils';
import confetti from 'canvas-confetti';
import {
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  AlertCircle
} from 'lucide-react';

function shuffle<T>(values: T[]): T[] {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export default function OnlineTestsView({ category = 'Exam' }: { category?: 'Exam' | 'Mock Test' }) {
  const { tests, testResults, currentUser, submitTest } = useLMS();
  const scheduledTests = tests.filter(test => (test.category || 'Exam') === category);
  const [activeTest, setActiveTest] = useState<OnlineTest | null>(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [optionOrderByQuestion, setOptionOrderByQuestion] = useState<Record<string, number[]>>({});
  const [timeLeft, setTimeLeft] = useState(1800);
  const [result, setResult] = useState<TestResult | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const assessmentForReport = activeTest ? scheduledTests.find(test => test.id === activeTest.id) : undefined;
  const resultsPublished = assessmentForReport?.publishedResults ?? activeTest?.publishedResults ?? false;

  const handleSubmit = useCallback(async () => {
    if (!activeTest) return;
    const elapsed = activeTest.durationMinutes * 60 - timeLeft;
    const normalizedAnswers = Object.fromEntries(
      Object.entries(answers).map(([questionId, answerIndex]) => [
        questionId,
        optionOrderByQuestion[questionId]?.[answerIndex] ?? answerIndex
      ])
    );
    setSubmissionError(null);
    try {
      const res = await submitTest(activeTest.id, normalizedAnswers, elapsed);
      setResult(res);
      if (res.status === 'PASSED' && activeTest.publishedResults) {
        confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
      }
    } catch (error) {
      setSubmissionError(error instanceof Error ? error.message : 'Your examination could not be submitted.');
    }
  }, [activeTest, answers, optionOrderByQuestion, submitTest, timeLeft]);

  useEffect(() => {
    if (!activeTest || result) return;
    if (timeLeft <= 0) {
      const timeout = setTimeout(handleSubmit, 0);
      return () => clearTimeout(timeout);
    }
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [activeTest, timeLeft, result, handleSubmit]);

  const handleStart = (test: OnlineTest) => {
    const questions = test.randomQuestions ? shuffle(test.questions) : [...test.questions];
    const optionOrders: Record<string, number[]> = {};
    const displayQuestions = questions.map(question => {
      const optionOrder = test.randomizeOptions
        ? shuffle(question.options.map((_, index) => index))
        : question.options.map((_, index) => index);
      optionOrders[question.id] = optionOrder;
      return {
        ...question,
        options: optionOrder.map(index => question.options[index]),
        correctOptionIndex: optionOrder.indexOf(question.correctOptionIndex)
      };
    });
    setActiveTest({ ...test, questions: displayQuestions });
    setOptionOrderByQuestion(optionOrders);
    setCurrentQIndex(0);
    setAnswers({});
    setTimeLeft(test.durationMinutes * 60);
    setResult(null);
    setSubmissionError(null);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          {category === 'Mock Test' ? 'Scheduled Mock Tests' : 'Scheduled Examinations'}
        </h1>
        <p className="text-xs text-slate-500">Timed evaluations with auto-submit, negative marking support, topic analytics, and explanations</p>
      </div>

      {!activeTest && !result && (
        <div className="space-y-5">
          {scheduledTests.length === 0 && (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <h2 className="text-sm font-bold text-slate-800">
                {category === 'Mock Test' ? 'No scheduled mock tests' : 'No examinations assigned'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {category === 'Mock Test'
                  ? 'Mock tests assigned to your institute batch will appear here.'
                  : 'Examinations assigned to your institute batch will appear here.'}
              </p>
            </div>
          )}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {scheduledTests.map(test => {
            const existingResult = testResults.find(item => item.testId === test.id && item.studentId === currentUser.id);
            const today = getLocalDateString();
            const opensLater = !!test.startDate && today < test.startDate;
            const isClosed = !!test.endDate && today > test.endDate;
            const canStart = !existingResult && !opensLater && !isClosed;
            return (
            <div key={test.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4 hover:shadow-md transition-all group">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {test.courseName}
                </span>
                <div className="flex items-center gap-1.5">
                  {test.negativeMarking && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                      -{Math.round((test.negativeMarkRatio ?? 0.25) * 100)}% Negative
                    </span>
                  )}
                  <span className="text-xs text-slate-500 font-mono">
                    {test.startDate || 'Open'} – {test.endDate || 'No end date'}
                  </span>
                </div>
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{test.testName}</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Passing Score: <strong>{test.passingMarks} / {test.maximumMarks}</strong> · Batch: {test.batch || 'All Batches'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Questions</div>
                  <div className="text-sm font-black text-slate-900">{test.questions.length} Qs</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Duration</div>
                  <div className="text-sm font-black text-slate-900">{test.durationMinutes} Mins</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Max Marks</div>
                  <div className="text-sm font-black text-emerald-700">{test.maximumMarks} Pts</div>
                </div>
              </div>

              <button
                disabled={!canStart}
                onClick={() => handleStart(test)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <span>
                  {existingResult
                    ? (test.publishedResults ? 'Results Published' : 'Attempt Submitted · Awaiting Results')
                    : opensLater
                      ? `Opens ${test.startDate}`
                      : isClosed
                        ? 'Examination Closed'
                        : 'Start Examination'}
                </span>
                {canStart && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
              {existingResult && test.publishedResults && (
                <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                  Your score: <strong>{existingResult.score}/{existingResult.maximumMarks} ({existingResult.percentage}%) · {existingResult.status}</strong>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTest(test);
                      setAnswers(existingResult.answers || {});
                      setOptionOrderByQuestion({});
                      setCurrentQIndex(0);
                      setResult(existingResult);
                      setSubmissionError(null);
                    }}
                    className="mt-2 block font-bold text-emerald-800 underline underline-offset-2"
                  >{existingResult.answers === undefined ? 'View score' : 'Review answers'}</button>
                </div>
              )}
            </div>
          );})}
          </div>
          {testResults.some(resultItem => scheduledTests.some(test => test.id === resultItem.testId) && resultItem.studentId === currentUser.id) && (
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-black text-slate-900">Published Results</h2>
              <div className="mt-3 space-y-2">
                {testResults
                  .filter(resultItem => resultItem.studentId === currentUser.id && scheduledTests.some(test => test.id === resultItem.testId && test.publishedResults))
                  .map(resultItem => (
                    <div key={resultItem.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                      <span className="font-bold text-slate-700">{resultItem.testName}</span>
                      <strong className="text-emerald-700">{resultItem.score}/{resultItem.maximumMarks} ({resultItem.percentage}%) · {resultItem.status}</strong>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTest && !result && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-md space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{activeTest.testName}</h2>
              <div className="text-xs text-slate-500">Question {currentQIndex + 1} of {activeTest.questions.length}</div>
            </div>

            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 font-mono text-xs font-bold text-amber-800">
              <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
              <span>{formatTime(timeLeft)}</span>
            </div>
          </div>

          {activeTest.negativeMarking && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Negative marking enabled: incorrect choices deduct 25% of question marks.</span>
            </div>
          )}

          {submissionError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-800">{submissionError}</p>}

          {(() => {
            const q = activeTest.questions[currentQIndex];
            const selectedOpt = answers[q.id];
            return (
              <div className="space-y-5">
                <div className="text-base font-bold text-slate-900 leading-relaxed">
                  {currentQIndex + 1}. {q.questionText}
                </div>

                <div className="space-y-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isChecked = selectedOpt === optIdx;
                    return (
                      <div
                        key={optIdx}
                        onClick={() => setAnswers(prev => ({ ...prev, [q.id]: optIdx }))}
                        className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                          isChecked ? 'bg-blue-50 border-blue-600 text-blue-900 font-bold' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold font-mono ${
                            isChecked ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span className="text-xs">{opt}</span>
                        </div>
                        {isChecked && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  <button
                    disabled={currentQIndex === 0}
                    onClick={() => setCurrentQIndex(prev => prev - 1)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </button>
                  {currentQIndex < activeTest.questions.length - 1 ? (
                    <button
                      onClick={() => setCurrentQIndex(prev => prev + 1)}
                      className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={handleSubmit}
                      className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Submit Assessment
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {result && activeTest && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              {resultsPublished ? (
                <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full uppercase ${
                  result.status === 'PASSED' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}>{result.status}</span>
              ) : (
                <span className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-extrabold uppercase text-amber-800">Submitted · Results pending</span>
              )}
              <h2 className="text-xl font-black text-slate-900 mt-2">{activeTest.testName} — Result</h2>
            </div>
            {resultsPublished && (
              <div className="text-center p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-3xl font-black text-blue-700">{result.percentage}%</div>
                <div className="text-xs font-bold text-slate-500">{result.score} / {result.maximumMarks} Marks</div>
              </div>
            )}
          </div>

          {!resultsPublished && (
            <p className="rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
              Your submission is saved. Your score, pass status, and answer explanations will appear after your tutor or institute administrator releases the results.
            </p>
          )}
          {resultsPublished && result.answers === undefined && (
            <p className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-600">This earlier attempt did not save its answer selections, so only the score is available.</p>
          )}
          {resultsPublished && result.answers !== undefined && <div className="space-y-2.5">
            {activeTest.questions.map((q, idx) => {
              const originalQuestion = assessmentForReport?.questions.find(question => question.id === q.id);
              const originalCorrectIndex = originalQuestion?.correctOptionIndex ?? q.correctOptionIndex;
              const displayedCorrectIndex = optionOrderByQuestion[q.id]?.indexOf(originalCorrectIndex) ?? q.correctOptionIndex;
              const correctAnswer = originalQuestion?.options[originalCorrectIndex] ?? q.options[q.correctOptionIndex];
              const explanation = originalQuestion?.explanation || q.explanation;
              const ok = answers[q.id] === displayedCorrectIndex;
              return (
                <div key={q.id} className={`p-3.5 rounded-2xl border text-xs space-y-1 ${ok ? 'bg-emerald-50/40 border-emerald-200' : 'bg-rose-50/40 border-rose-200'}`}>
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>{idx + 1}. {q.questionText}</span>
                    {ok ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-rose-600" />}
                  </div>
                  <div className="text-slate-600">
                    Correct Answer: <strong className="text-emerald-700">{correctAnswer}</strong> · {explanation}
                  </div>
                </div>
              );
            })}
          </div>}

          <button
            onClick={() => {
              setActiveTest(null);
              setResult(null);
              setSubmissionError(null);
            }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Back to Assessments
          </button>
        </div>
      )}
    </div>
  );
}
