'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useLMS } from '@/lib/store';
import { MockTestAttempt, TestQuestion } from '@/types';
import OnlineTestsView from '@/components/student/OnlineTestsView';
import confetti from 'canvas-confetti';
import {
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Flag,
  Sparkles,
  TrendingUp,
  History
} from 'lucide-react';

const MOCK_TECHNOLOGIES = ['All', 'Java', 'Python', 'SQL', 'React.js', 'Spring Boot', 'Aptitude', 'Communication Skills'];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function MockTestsView() {
  const { questionBank, currentUser, mockTestAttempts, saveMockTestAttempt } = useLMS();

  const [selectedTech, setSelectedTech] = useState('All');
  const [selectedDiff, setSelectedDiff] = useState('All');
  const [questionCount, setQuestionCount] = useState(5);
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [negativeMarking, setNegativeMarking] = useState(false);

  const [activeQuestions, setActiveQuestions] = useState<TestQuestion[] | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [timeLeft, setTimeLeft] = useState(15 * 60);
  const [activeAttempt, setActiveAttempt] = useState<MockTestAttempt | null>(null);

  const matchingQuestions = questionBank.filter(q => {
    const matchTech = selectedTech === 'All' || (q.topic || '').toLowerCase() === selectedTech.toLowerCase();
    const matchDiff = selectedDiff === 'All' || (q.difficulty || 'Beginner') === selectedDiff;
    return matchTech && matchDiff;
  });

  const handleStartMock = () => {
    if (matchingQuestions.length === 0) return;
    const picked = shuffleArray(matchingQuestions).slice(0, Math.min(questionCount, matchingQuestions.length));
    setActiveQuestions(picked);
    setCurrentIdx(0);
    setAnswers({});
    setFlagged({});
    setTimeLeft(durationMinutes * 60);
    setActiveAttempt(null);
  };

  const handleSubmitMockTest = useCallback(() => {
    if (!activeQuestions) return;
    let score = 0;
    let correct = 0;
    let wrong = 0;
    let unattempted = 0;
    const topicStats: Record<string, { correct: number; total: number }> = {};

    activeQuestions.forEach(q => {
      const topic = q.topic || 'General';
      if (!topicStats[topic]) topicStats[topic] = { correct: 0, total: 0 };
      topicStats[topic].total += 1;

      if (answers[q.id] === undefined) {
        unattempted++;
      } else if (answers[q.id] === q.correctOptionIndex) {
        score += q.marks || 10;
        correct++;
        topicStats[topic].correct += 1;
      } else {
        wrong++;
        if (negativeMarking) score -= (q.marks || 10) * 0.25;
      }
    });

    score = Math.max(0, Math.round(score * 10) / 10);
    const maxMarks = activeQuestions.reduce((sum, question) => sum + (question.marks || 10), 0);
    const attemptedCount = correct + wrong;
    const accuracy = attemptedCount > 0 ? Math.round((correct / attemptedCount) * 100) : 0;
    const weakTopics = Object.entries(topicStats)
      .filter(([, stats]) => stats.correct / stats.total < 0.7)
      .map(([topic]) => topic);

    const attempt: MockTestAttempt = {
      id: `mock-${Date.now()}`,
      studentId: currentUser.id,
      technology: selectedTech,
      difficulty: selectedDiff,
      questionCount: activeQuestions.length,
      durationMinutes,
      score,
      maximumMarks: maxMarks,
      percentage: Math.round((score / maxMarks) * 100),
      accuracy,
      correctCount: correct,
      wrongCount: wrong,
      unattemptedCount: unattempted,
      weakTopics,
      timeTakenSeconds: durationMinutes * 60 - timeLeft,
      completedAt: new Date().toLocaleString(),
      answers,
      questions: activeQuestions
    };

    setActiveAttempt(attempt);
    saveMockTestAttempt(attempt);

    if (attempt.percentage >= 60) {
      try {
        confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
      } catch {}
    }
  }, [activeQuestions, answers, currentUser.id, durationMinutes, negativeMarking, saveMockTestAttempt, selectedDiff, selectedTech, timeLeft]);

  useEffect(() => {
    if (!activeQuestions || activeAttempt) return;
    if (timeLeft <= 0) {
      const timeout = setTimeout(handleSubmitMockTest, 0);
      return () => clearTimeout(timeout);
    }
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [activeQuestions, timeLeft, activeAttempt, handleSubmitMockTest]);

  const formatTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <OnlineTestsView category="Mock Test" />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>IntelSkill Assessment Center — Mock Tests</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold">
              Self-Practice Engine
            </span>
          </h1>
          <p className="text-xs text-slate-500">
            Practice anytime without waiting for institute exams — randomized question banks, negative marking, and weak-area analytics
          </p>
        </div>
      </div>

      {/* Configurator */}
      {!activeQuestions && !activeAttempt && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900">Build Custom Mock Test</h2>
                <p className="text-xs text-slate-500">Select technology, difficulty, question count, and timer</p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              {questionBank.length === 0 ? (
                <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  The mock-practice question bank is still loading or has no available questions. Please try again shortly.
                </p>
              ) : matchingQuestions.length === 0 ? (
                <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  No questions match this subject and difficulty. Choose another filter combination.
                </p>
              ) : (
                <p className="text-[11px] text-slate-500">
                  {matchingQuestions.length} questions match your selected subject and difficulty.
                </p>
              )}
              <div>
                <label className="font-bold text-slate-700 block mb-1.5">Technology / Subject</label>
                <div className="flex flex-wrap gap-1.5">
                  {MOCK_TECHNOLOGIES.map(t => (
                    <button
                      key={t}
                      onClick={() => setSelectedTech(t)}
                      className={`px-3 py-1.5 rounded-xl border font-bold cursor-pointer ${
                        selectedTech === t ? 'bg-blue-600 border-blue-600 text-white' : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Difficulty</label>
                  <select
                    value={selectedDiff}
                    onChange={e => setSelectedDiff(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    {['All', 'Beginner', 'Intermediate', 'Advanced'].map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Questions</label>
                  <select
                    value={questionCount}
                    onChange={e => setQuestionCount(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    {[3, 5, 8, 10, 12].map(n => (
                      <option key={n} value={n}>{n} Questions</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Duration</label>
                  <select
                    value={durationMinutes}
                    onChange={e => setDurationMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    {[5, 10, 15, 25, 30].map(m => (
                      <option key={m} value={m}>{m} Minutes</option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={negativeMarking}
                  onChange={e => setNegativeMarking(e.target.checked)}
                  className="rounded"
                />
                <span className="font-bold text-slate-700">Enable Negative Marking (-25% per wrong answer)</span>
              </label>

              <button
                onClick={handleStartMock}
                disabled={matchingQuestions.length === 0}
                className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Start Mock Test</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Previous Attempts */}
          <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-blue-600" /> Recent Mock Attempts ({mockTestAttempts.length})
            </h3>
            {mockTestAttempts.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-400">
                Complete your first mock test to unlock accuracy and weak-topic analytics.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {mockTestAttempts.map(att => (
                  <div key={att.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{att.technology} ({att.difficulty})</div>
                      <div className="text-[11px] text-slate-500">
                        Accuracy: {att.accuracy}% · {att.correctCount}/{att.questionCount} Correct
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-black text-blue-700">{att.percentage}%</div>
                      <button
                        onClick={() => {
                          setActiveQuestions(att.questions);
                          setActiveAttempt(att);
                        }}
                        className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                      >
                        Review
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Active Mock Test */}
      {activeQuestions && !activeAttempt && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-black text-slate-900">{selectedTech} Mock Assessment</h2>
                <div className="text-xs text-slate-500">Question {currentIdx + 1} of {activeQuestions.length}</div>
              </div>
              <div className="px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 font-mono text-xs font-bold text-amber-800 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>{formatTime(timeLeft)}</span>
              </div>
            </div>

            {(() => {
              const q = activeQuestions[currentIdx];
              const chosen = answers[q.id];
              return (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      {q.topic || 'General'} · {q.difficulty || 'Intermediate'}
                    </span>
                    <button
                      onClick={() => setFlagged(prev => ({ ...prev, [q.id]: !prev[q.id] }))}
                      className={`text-xs font-bold flex items-center gap-1 px-2.5 py-1 rounded-lg border cursor-pointer ${
                        flagged[q.id] ? 'bg-amber-100 border-amber-300 text-amber-800' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <Flag className="w-3 h-3" /> {flagged[q.id] ? 'Marked for Review' : 'Mark for Review'}
                    </button>
                  </div>

                  <div className="text-base font-bold text-slate-900">{currentIdx + 1}. {q.questionText}</div>

                  <div className="space-y-2.5">
                    {q.options.map((opt, idx) => (
                      <div
                        key={idx}
                        onClick={() => setAnswers(prev => ({ ...prev, [q.id]: idx }))}
                        className={`p-3.5 rounded-2xl border cursor-pointer flex items-center justify-between ${
                          chosen === idx ? 'bg-blue-50 border-blue-600 text-blue-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold font-mono ${
                            chosen === idx ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="text-xs">{opt}</span>
                        </div>
                        {chosen === idx && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <button
                      disabled={currentIdx === 0}
                      onClick={() => setCurrentIdx(prev => prev - 1)}
                      className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      Previous
                    </button>
                    {currentIdx < activeQuestions.length - 1 ? (
                      <button
                        onClick={() => setCurrentIdx(prev => prev + 1)}
                        className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Next Question
                      </button>
                    ) : (
                      <button
                        onClick={handleSubmitMockTest}
                        className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer"
                      >
                        Submit Mock Test
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Question Navigator Palette */}
          <div className="lg:col-span-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 h-fit">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">Question Navigator</h3>
            <div className="grid grid-cols-5 gap-2">
              {activeQuestions.map((q, idx) => {
                const answered = answers[q.id] !== undefined;
                const isFlagged = flagged[q.id];
                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      currentIdx === idx
                        ? 'ring-2 ring-blue-500 border-blue-600 bg-blue-50 text-blue-700'
                        : isFlagged
                        ? 'bg-amber-100 border-amber-300 text-amber-800'
                        : answered
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <button
              onClick={handleSubmitMockTest}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
            >
              Submit & View Analytics
            </button>
          </div>
        </div>
      )}

      {/* Results & Explanations */}
      {activeAttempt && (
        <div className="space-y-5 animate-in fade-in">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400">Score</div>
              <div className="text-2xl font-black text-blue-700">{activeAttempt.score} / {activeAttempt.maximumMarks}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400">Percentage</div>
              <div className="text-2xl font-black text-emerald-700">{activeAttempt.percentage}%</div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400">Accuracy</div>
              <div className="text-2xl font-black text-indigo-700">{activeAttempt.accuracy}%</div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400">Correct / Wrong</div>
              <div className="text-xl font-black text-slate-800">
                <span className="text-emerald-600">{activeAttempt.correctCount}</span> / <span className="text-rose-600">{activeAttempt.wrongCount}</span>
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400">Time Taken</div>
              <div className="text-xl font-black text-slate-800">{formatTime(activeAttempt.timeTakenSeconds)}</div>
            </div>
          </div>

          {activeAttempt.weakTopics.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Recommended Practice Topics (Weak Areas):</strong> {activeAttempt.weakTopics.join(', ')}
              </span>
            </div>
          )}

          <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3 shadow-xs">
            <h3 className="text-sm font-black text-slate-900">Detailed Solutions & Explanations</h3>
            {activeAttempt.questions.map((q, i) => {
              const userChoice = activeAttempt.answers[q.id];
              const isCorrect = userChoice === q.correctOptionIndex;
              return (
                <div key={q.id} className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
                  isCorrect ? 'bg-emerald-50/40 border-emerald-200' : 'bg-rose-50/40 border-rose-200'
                }`}>
                  <div className="flex items-center justify-between gap-2 font-bold text-slate-900">
                    <span>Q{i + 1}. {q.questionText}</span>
                    {isCorrect ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                  </div>
                  <div className="text-slate-600">
                    Your Answer: <strong>{userChoice !== undefined ? q.options[userChoice] : 'Unattempted'}</strong> · Correct Answer:{' '}
                    <strong className="text-emerald-700">{q.options[q.correctOptionIndex]}</strong>
                  </div>
                  <div className="text-slate-700 bg-white/80 p-2.5 rounded-xl border border-slate-200/80">
                    <strong>Explanation:</strong> {q.explanation}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-center gap-3">
            <button
              onClick={() => {
                setActiveQuestions(null);
                setActiveAttempt(null);
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Configure & Retake Mock Test</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
