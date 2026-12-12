'use client';

import React, { useState, useEffect } from 'react';
import { useLMS } from '@/lib/store';
import { CodeExecutionResult } from '@/types';
import { getCodeLabAiResponse } from '@/lib/aiEngines';
import confetti from 'canvas-confetti';
import {
  Play,
  Send,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Cpu,
  Sparkles,
  Lock,
  Eye,
  History,
  ChevronDown,
  ChevronUp,
  Layers,
  Code2,
  ShieldCheck,
  Lightbulb,
  Wrench,
  Gauge,
  BookOpen,
  HardDrive,
  MonitorPlay,
  Bot
} from 'lucide-react';

type SupportedLang =
  | 'java'
  | 'python'
  | 'c'
  | 'cpp'
  | 'javascript'
  | 'typescript'
  | 'php'
  | 'sql'
  | 'html'
  | 'css';

const LANGUAGES: { val: SupportedLang; label: string; runtime: string }[] = [
  { val: 'java', label: 'Java', runtime: 'Java (OpenJDK 17)' },
  { val: 'python', label: 'Python', runtime: 'Python 3.11' },
  { val: 'c', label: 'C', runtime: 'C (GCC 13)' },
  { val: 'cpp', label: 'C++', runtime: 'C++ (G++ 13)' },
  { val: 'javascript', label: 'JavaScript', runtime: 'JavaScript (Node 22 VM)' },
  { val: 'typescript', label: 'TypeScript', runtime: 'TypeScript 5 (VM Sandbox)' },
  { val: 'php', label: 'PHP', runtime: 'PHP 8.3 (Restricted CLI)' },
  { val: 'sql', label: 'SQL', runtime: 'SQL Sandbox Engine' },
  { val: 'html', label: 'HTML', runtime: 'HTML5 Preview' },
  { val: 'css', label: 'CSS', runtime: 'CSS3 Grid/Flex Preview' }
];

const DIFFICULTIES = ['All', 'Beginner', 'Intermediate', 'Advanced', 'Interview Level'] as const;

function normalizeDifficulty(d: string): string {
  if (d === 'Easy') return 'Beginner';
  if (d === 'Medium') return 'Intermediate';
  if (d === 'Hard') return 'Advanced';
  return d;
}

export default function PracticeView() {
  const { problems, executeCode, submissions } = useLMS();

  const [levelFilter, setLevelFilter] = useState<(typeof DIFFICULTIES)[number]>('All');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [topicFilter, setTopicFilter] = useState<string>('All');

  const uniqueTopics = ['All', ...Array.from(new Set(problems.map(p => p.category || p.topic || 'General')))];

  const filteredProblems = problems.filter(p => {
    const matchesLevel = levelFilter === 'All' || normalizeDifficulty(p.difficulty) === levelFilter;
    const matchesLang =
      languageFilter === 'all' ||
      p.language?.toLowerCase() === languageFilter.toLowerCase() ||
      Boolean(p.starterCodeTemplates?.[languageFilter]);
    const matchesTopic = topicFilter === 'All' || (p.category || p.topic || 'General') === topicFilter;
    return matchesLevel && matchesLang && matchesTopic;
  });

  const [selectedProblem, setSelectedProblem] = useState(filteredProblems[0] || problems[0]);
  const [language, setLanguage] = useState<SupportedLang>('javascript');
  const [code, setCode] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<CodeExecutionResult | null>(null);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [customInput, setCustomInput] = useState('');
  const [activeBottomTab, setActiveBottomTab] = useState<'testcases' | 'customInput' | 'output' | 'preview' | 'history'>('testcases');
  const [expandedTc, setExpandedTc] = useState<Record<string, boolean>>({});
  const [hasSubmittedCurrent, setHasSubmittedCurrent] = useState(false);

  // AI Assistant state
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [aiReply, setAiReply] = useState<string>('');
  const [aiActionTitle, setAiActionTitle] = useState<string>('IntelSkill AI Coding Assistant');

  useEffect(() => {
    if (selectedProblem) {
      const preferredLang = (selectedProblem.language as SupportedLang) || 'javascript';
      const availableLang = selectedProblem.starterCodeTemplates?.[language]
        ? language
        : selectedProblem.starterCodeTemplates?.[preferredLang]
        ? preferredLang
        : (Object.keys(selectedProblem.starterCodeTemplates || {})[0] as SupportedLang) || 'javascript';

      setLanguage(availableLang);
      setCode(selectedProblem.starterCodeTemplates?.[availableLang] || '');
      setCustomInput(selectedProblem.sampleInput || '');
      setResult(null);
      setHasSubmittedCurrent(false);
      setAiReply('');
    }
  }, [selectedProblem]);

  useEffect(() => {
    if (filteredProblems.length > 0 && !filteredProblems.some(p => p.id === selectedProblem?.id)) {
      setSelectedProblem(filteredProblems[0]);
    }
  }, [levelFilter, languageFilter, topicFilter]);

  const handleLanguageChange = (lang: SupportedLang) => {
    setLanguage(lang);
    if (selectedProblem?.starterCodeTemplates?.[lang]) {
      setCode(selectedProblem.starterCodeTemplates[lang]);
    } else {
      setCode(`// Write your ${lang.toUpperCase()} solution for: ${selectedProblem?.title || 'Challenge'}\n`);
    }
    setResult(null);
    setExecutionError(null);
  };

  const handleRun = async () => {
    if (!selectedProblem) return;
    setIsRunning(true);
    setExecutionError(null);
    setActiveBottomTab(language === 'html' || language === 'css' ? 'preview' : 'output');
    try {
      const res = await executeCode(selectedProblem.id, language, code, customInput, 'RUN');
      setResult(res);
      if (res.status === 'PASSED') {
        try {
          confetti({ particleCount: 45, spread: 60, origin: { y: 0.7 } });
        } catch {}
      }
    } catch (error) {
      setExecutionError(error instanceof Error ? error.message : 'CodeLab execution failed.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmitSolution = async () => {
    if (!selectedProblem) return;
    setIsSubmitting(true);
    setExecutionError(null);
    setActiveBottomTab(language === 'html' || language === 'css' ? 'preview' : 'testcases');
    try {
      const res = await executeCode(selectedProblem.id, language, code, customInput, 'SUBMIT');
      setResult(res);
      setHasSubmittedCurrent(true);
      if (res.status === 'PASSED') {
        try {
          confetti({ particleCount: 110, spread: 80, origin: { y: 0.6 } });
        } catch {}
      }
    } catch (error) {
      setExecutionError(error instanceof Error ? error.message : 'CodeLab submission failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const runAiAssistant = (action: 'explain' | 'hint' | 'error' | 'complexity' | 'improve' | 'solution' | 'generate', title: string) => {
    if (!selectedProblem) return;
    setShowAiPanel(true);
    setAiActionTitle(title);
    const reply = getCodeLabAiResponse({
      action,
      problem: selectedProblem,
      language,
      code,
      compilerOutput: result?.compilerOutput
    });
    setAiReply(reply);
  };

  const visibleTestCases = selectedProblem?.testCases?.filter(tc => !tc.isHidden && !tc.hidden) || [];

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* IntelSkill CodeLab Hero Bar */}
      <div className="p-4 rounded-3xl bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
              IntelSkill CodeLab
            </span>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> Dedicated Sandbox Required
            </span>
          </div>
          <h1 className="text-xl font-black tracking-tight">AI-Powered 10-Language Programming Practice Platform</h1>
          <p className="text-xs text-slate-300">
            Executable languages require the configured sandbox service; HTML/CSS run only as an isolated preview.
          </p>
        </div>
        <button
          onClick={() => setShowAiPanel(prev => !prev)}
          className="px-4 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 shrink-0 shadow-lg shadow-cyan-500/20 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>{showAiPanel ? 'Hide AI Coding Assistant' : 'Open AI Coding Assistant'}</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-blue-600" />
            <span>Difficulty:</span>
          </span>
          <div className="flex items-center gap-1 flex-wrap">
            {DIFFICULTIES.map(lvl => (
              <button
                key={lvl}
                onClick={() => setLevelFilter(lvl)}
                className={`px-2.5 py-1 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  levelFilter === lvl ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Topic:</span>
          <select
            value={topicFilter}
            onChange={e => setTopicFilter(e.target.value)}
            className="bg-slate-100 text-slate-800 font-bold text-xs rounded-xl px-2.5 py-1 border border-slate-200"
          >
            {uniqueTopics.map(t => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 ml-1">
            <Code2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Language:</span>
          </span>
          <select
            value={languageFilter}
            onChange={e => setLanguageFilter(e.target.value)}
            className="bg-slate-900 text-white font-bold text-xs rounded-xl px-2.5 py-1 border border-slate-800"
          >
            <option value="all">All 10 Languages</option>
            {LANGUAGES.map(l => (
              <option key={l.val} value={l.val}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Problem & Language Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Question Bank:</span>
              <select
                value={selectedProblem?.id}
                onChange={e => {
                  const p = problems.find(item => item.id === e.target.value);
                  if (p) {
                    setSelectedProblem(p);
                    setExecutionError(null);
                  }
                }}
                className="bg-slate-100 text-slate-900 font-bold text-xs rounded-xl px-3 py-1.5 border border-slate-300 focus:outline-none focus:border-blue-500 max-w-xs md:max-w-md"
              >
                {filteredProblems.map(p => (
                  <option key={p.id} value={p.id}>
                    [{normalizeDifficulty(p.difficulty)}] {p.title}
                  </option>
                ))}
              </select>
              {selectedProblem && (
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {normalizeDifficulty(selectedProblem.difficulty)}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 font-medium flex items-center gap-2 flex-wrap">
              <span>Topic: <strong className="text-slate-700">{selectedProblem?.topic || selectedProblem?.category}</strong></span>
              <span>•</span>
              <span className="text-blue-600 font-semibold">
                {visibleTestCases.length} Sample + Server-Side Hidden Tests
              </span>
              {selectedProblem?.timeComplexityHint && (
                <>
                  <span>•</span>
                  <span className="text-emerald-700 font-mono font-semibold">Target: {selectedProblem.timeComplexityHint}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={language}
            onChange={e => handleLanguageChange(e.target.value as SupportedLang)}
            className="bg-slate-100 text-blue-700 font-bold text-xs rounded-xl px-3 py-1.5 border border-slate-300 focus:outline-none"
          >
            {LANGUAGES.map(l => (
              <option key={l.val} value={l.val}>
                {l.runtime}
              </option>
            ))}
          </select>

          <button
            onClick={() => handleLanguageChange(language)}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 transition-colors cursor-pointer"
            title="Reset Starter Code"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={handleRun}
            disabled={isRunning || isSubmitting}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isRunning ? 'Executing...' : 'Run Code'}</span>
          </button>

          <button
            onClick={handleSubmitSolution}
            disabled={isRunning || isSubmitting}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-sm shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isSubmitting ? 'Evaluating...' : 'Submit Solution'}</span>
          </button>
        </div>
      </div>

      {executionError && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
        >
          CodeLab could not execute this submission: {executionError}
        </div>
      )}

      {/* AI Coding Assistant Drawer */}
      {showAiPanel && (
        <div className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50/90 to-cyan-50/70 p-5 space-y-3 shadow-xs animate-in fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-indigo-600 text-white">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">{aiActionTitle}</h3>
                <p className="text-[11px] text-slate-600">Optional AI mentor — hints, complexity analysis, debugging & solution walkthroughs</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => runAiAssistant('explain', 'Problem Explanation')} className="px-2.5 py-1.5 rounded-xl bg-white border border-indigo-200 text-indigo-700 text-[11px] font-bold flex items-center gap-1 hover:bg-indigo-50 cursor-pointer">
                <BookOpen className="w-3 h-3" /> Explain Question
              </button>
              <button onClick={() => runAiAssistant('hint', 'Progressive Hint')} className="px-2.5 py-1.5 rounded-xl bg-white border border-amber-200 text-amber-700 text-[11px] font-bold flex items-center gap-1 hover:bg-amber-50 cursor-pointer">
                <Lightbulb className="w-3 h-3" /> Give Hint
              </button>
              <button onClick={() => runAiAssistant('error', 'Compilation / Runtime Diagnostics')} className="px-2.5 py-1.5 rounded-xl bg-white border border-rose-200 text-rose-700 text-[11px] font-bold flex items-center gap-1 hover:bg-rose-50 cursor-pointer">
                <Wrench className="w-3 h-3" /> Explain Error
              </button>
              <button onClick={() => runAiAssistant('complexity', 'Time & Space Complexity')} className="px-2.5 py-1.5 rounded-xl bg-white border border-emerald-200 text-emerald-700 text-[11px] font-bold flex items-center gap-1 hover:bg-emerald-50 cursor-pointer">
                <Gauge className="w-3 h-3" /> Time/Space Complexity
              </button>
              <button onClick={() => runAiAssistant('improve', 'Code Quality Improvements')} className="px-2.5 py-1.5 rounded-xl bg-white border border-blue-200 text-blue-700 text-[11px] font-bold flex items-center gap-1 hover:bg-blue-50 cursor-pointer">
                <Sparkles className="w-3 h-3" /> Improve Code
              </button>
              <button onClick={() => runAiAssistant('generate', 'Extra Practice Variant')} className="px-2.5 py-1.5 rounded-xl bg-white border border-purple-200 text-purple-700 text-[11px] font-bold flex items-center gap-1 hover:bg-purple-50 cursor-pointer">
                <Code2 className="w-3 h-3" /> Practice Variant
              </button>
              <button
                onClick={() => runAiAssistant('solution', hasSubmittedCurrent ? 'Solution Walkthrough' : 'Reference Approach')}
                className="px-2.5 py-1.5 rounded-xl bg-indigo-600 text-white text-[11px] font-bold flex items-center gap-1 hover:bg-indigo-700 cursor-pointer"
              >
                <CheckCircle2 className="w-3 h-3" /> {hasSubmittedCurrent ? 'Explain Solution' : 'Show Solution'}
              </button>
            </div>
          </div>
          {aiReply && (
            <div className="p-4 rounded-2xl bg-white border border-indigo-100 text-xs text-slate-800 whitespace-pre-wrap font-mono leading-relaxed">
              {aiReply}
            </div>
          )}
        </div>
      )}

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Problem Statement */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs max-h-[760px] overflow-y-auto">
          <div className="space-y-2 border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">{selectedProblem?.title}</h2>
            <p className="text-xs text-slate-700 leading-relaxed">{selectedProblem?.description}</p>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">Input Format</span>
              <p className="mt-1 p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-mono text-[11px] whitespace-pre-line">
                {selectedProblem?.inputFormat}
              </p>
            </div>
            <div>
              <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">Output Format</span>
              <p className="mt-1 p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-mono text-[11px] whitespace-pre-line">
                {selectedProblem?.outputFormat}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="font-bold text-slate-400 uppercase text-[10px] mb-1">Sample Input</div>
              <pre className="font-mono text-slate-800 text-[11px] whitespace-pre-wrap">{selectedProblem?.sampleInput}</pre>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="font-bold text-slate-400 uppercase text-[10px] mb-1">Sample Output</div>
              <pre className="font-mono text-emerald-700 text-[11px] font-bold">{selectedProblem?.sampleOutput}</pre>
            </div>
          </div>

          {/* Visible Test Case Accordion */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span className="flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-blue-600" /> Visible Test Cases ({visibleTestCases.length})
              </span>
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <Lock className="w-3 h-3" /> Hidden Tests Run Privately
              </span>
            </div>

            {visibleTestCases.map((tc, idx) => (
              <div key={tc.id} className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden text-xs">
                <button
                  onClick={() => setExpandedTc(prev => ({ ...prev, [tc.id]: !prev[tc.id] }))}
                  className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <span className="font-semibold text-slate-700">Test Case #{idx + 1}</span>
                  {expandedTc[tc.id] ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                </button>
                {expandedTc[tc.id] && (
                  <div className="px-3 pb-3 pt-1 border-t border-slate-200/70 grid grid-cols-2 gap-2 font-mono text-[10px]">
                    <div>
                      <span className="text-slate-400">Input:</span>
                      <pre className="text-slate-700 mt-0.5 bg-white p-1.5 rounded border border-slate-200 whitespace-pre-wrap">{tc.input}</pre>
                    </div>
                    <div>
                      <span className="text-slate-400">Expected:</span>
                      <pre className="text-emerald-700 font-bold mt-0.5 bg-white p-1.5 rounded border border-slate-200">{tc.expectedOutput}</pre>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Code Editor + Bottom Tabs */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="rounded-3xl border border-slate-800 bg-slate-950 overflow-hidden shadow-lg">
            <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <span className="text-[11px] font-bold text-slate-300 ml-2">
                  Solution.{language === 'python' ? 'py' : language === 'javascript' ? 'js' : language === 'typescript' ? 'ts' : language}
                </span>
              </div>
              <span className="text-[10px] text-amber-300 font-sans font-bold">Execution service required</span>
            </div>

            <textarea
              value={code}
              onChange={e => setCode(e.target.value)}
              spellCheck={false}
              className="w-full h-80 p-4 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed focus:outline-none resize-none selection:bg-blue-600/40"
              placeholder="Write your clean, optimized solution here..."
            />
          </div>

          {/* Execution & Results Console */}
          <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="px-4 pt-2 border-b border-slate-200 flex items-center justify-between bg-slate-50/70 flex-wrap gap-2">
              <div className="flex items-center gap-1 overflow-x-auto">
                {[
                  { id: 'testcases', label: 'Test Cases', icon: CheckCircle2 },
                  { id: 'output', label: 'Console Output', icon: Cpu },
                  { id: 'customInput', label: 'Custom Input', icon: Sparkles },
                  ...(language === 'html' || language === 'css' ? [{ id: 'preview', label: 'Live Preview', icon: MonitorPlay }] : []),
                  { id: 'history', label: `Submissions (${submissions.length})`, icon: History }
                ].map(tab => {
                  const Icon = tab.icon;
                  const active = activeBottomTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveBottomTab(tab.id as any)}
                      className={`px-3 py-2 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                        active ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {result && (
                <div className="flex items-center gap-2 pb-1 text-[11px] font-mono">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-blue-600" /> {result.executionTime}
                  </span>
                  {result.memoryUsage && (
                    <span className="text-slate-500 flex items-center gap-1">
                      <HardDrive className="w-3 h-3 text-purple-600" /> {result.memoryUsage}
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                      ['PASSED', 'EXECUTED', 'PREVIEW_ONLY'].includes(result.status)
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {result.status === 'EXECUTED'
                      ? 'Executed'
                      : result.status === 'PREVIEW_ONLY'
                        ? 'Preview only'
                        : `${result.passedTestCases}/${result.totalTestCases} Passed`}
                  </span>
                </div>
              )}
            </div>

            <div className="p-4 min-h-[190px] max-h-[320px] overflow-y-auto text-xs">
              {activeBottomTab === 'customInput' && (
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Custom Standard Input (stdin):</label>
                  <textarea
                    rows={4}
                    value={customInput}
                    onChange={e => setCustomInput(e.target.value)}
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              {activeBottomTab === 'preview' && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">HTML/CSS Preview Output</div>
                  <iframe
                    title="CodeLab Preview"
                    sandbox=""
                    srcDoc={result?.previewHtml || (language === 'html' ? code : `<style>${code}</style><div class="kpi-grid"><div class="kpi-card"><div class="kpi-title">Preview</div><div class="kpi-val">96%</div></div></div>`)}
                    className="w-full h-48 rounded-2xl border border-slate-200 bg-slate-50"
                  />
                </div>
              )}

              {activeBottomTab === 'output' && (
                <div className="space-y-3">
                  {!result ? (
                    <div className="text-center py-8 text-slate-400">Click <strong>Run Code</strong> to send executable code to the dedicated sandbox. HTML/CSS render as a preview only.</div>
                  ) : (
                    <>
                      <div className={`p-3 rounded-2xl border font-mono text-[11px] ${
                        result.compilationStatus === 'Error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-slate-900 border-slate-800 text-emerald-300'
                      }`}>
                        <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                          {result.sandboxMode || 'CodeLab Sandbox'}
                        </div>
                        <pre className="whitespace-pre-wrap">{result.compilerOutput}</pre>
                      </div>
                      <div className="grid grid-cols-2 gap-3 font-mono text-[11px]">
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                          <div className="text-slate-400 text-[10px]">Program Output (stdout):</div>
                          <div className="font-bold text-slate-900 mt-1">{result.userOutput || '(empty)'}</div>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                          <div className="text-slate-400 text-[10px]">Expected Output:</div>
                          <div className="font-bold text-emerald-700 mt-1">{result.expectedOutput}</div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {activeBottomTab === 'testcases' && (
                <div className="space-y-2.5">
                  {!result ? (
                    <div className="text-center py-8 text-slate-400">
                      Submit your solution to grade it against the server-side test cases.
                    </div>
                  ) : result.status === 'COMPILATION_ERROR' ? (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 font-mono text-xs whitespace-pre-wrap">
                      {result.compilerOutput}
                    </div>
                  ) : (
                    result.testCaseResults.map((tc, i) => (
                      <div
                        key={tc.testCaseId || i}
                        className={`p-3 rounded-2xl border flex items-center justify-between ${
                          tc.passed ? 'bg-emerald-50/60 border-emerald-200' : 'bg-rose-50/60 border-rose-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          {tc.passed ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-rose-600" />}
                          <div>
                            <div className="font-bold text-slate-800 flex items-center gap-1.5">
                              <span>Case #{i + 1}</span>
                              {tc.isHidden && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 font-mono">HIDDEN</span>
                              )}
                            </div>
                            {!tc.isHidden && (
                              <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                                Got: <strong className={tc.passed ? 'text-emerald-700' : 'text-rose-700'}>{tc.actualOutput}</strong> · Expected: <strong>{tc.expectedOutput}</strong>
                              </div>
                            )}
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500">{tc.executionTime || result.executionTime}</span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeBottomTab === 'history' && (
                <div className="space-y-2">
                  {submissions.length === 0 ? (
                    <div className="text-center py-8 text-slate-400">No submissions recorded in this session yet.</div>
                  ) : (
                    submissions.map(sub => (
                      <div key={sub.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-900">{sub.problemTitle}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {sub.language.toUpperCase()} · {sub.passedTestCases}/{sub.totalTestCases} Passed · {sub.executionTime} · {sub.timestamp}
                          </div>
                        </div>
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                          sub.status === 'PASSED' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                        }`}>
                          {sub.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
