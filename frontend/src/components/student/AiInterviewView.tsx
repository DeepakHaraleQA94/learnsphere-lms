'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useLMS } from '@/lib/store';
import { AiInterviewSession } from '@/types';
import { DEFAULT_TECHNICAL_RUBRIC, DEFAULT_NON_TECH_RUBRIC } from '@/lib/aiEngines';
import confetti from 'canvas-confetti';
import {
  Bot,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Sparkles,
  Award,
  CheckCircle2,
  TrendingUp,
  RotateCcw,
  Zap,
  Clock,
  History,
  MessageSquare,
  SlidersHorizontal
} from 'lucide-react';

const TECHNICAL_ROLES = [
  'Java Developer',
  'Python Developer',
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'React Developer',
  'Angular Developer',
  'Spring Boot Developer',
  'SQL Developer',
  'Data Analyst'
];

const NON_TECHNICAL_ROLES = [
  'HR Interview',
  'Communication Skills',
  'Business Communication',
  'Customer Support',
  'Aptitude',
  'General Interview Preparation'
];

const TECHNOLOGIES = ['Java', 'Python', 'React', 'Spring Boot', 'SQL', 'JavaScript', 'TypeScript', 'Angular', 'Communication'];
const EXPERIENCE_LEVELS = ['Fresher (0-1 yr)', 'Junior (1-3 yrs)', 'Mid-Level (3-5 yrs)', 'Senior (5+ yrs)'];

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export default function AiInterviewView() {
  const {
    startAiInterview,
    answerAiQuestion,
    finishAiInterviewEarly,
    resetActiveInterview,
    activeInterview,
    interviewHistory
  } = useLMS();

  const [activeView, setActiveView] = useState<'studio' | 'history'>('studio');
  const [selectedHistorySession, setSelectedHistorySession] = useState<AiInterviewSession | null>(null);

  const [interviewCategory, setInterviewCategory] = useState<'Technical' | 'Non-Technical' | 'Technical + Behavioral'>('Technical + Behavioral');
  const [jobRole, setJobRole] = useState('Java Developer');
  const [technology, setTechnology] = useState('Java');
  const [experienceLevel, setExperienceLevel] = useState('Fresher (0-1 yr)');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [questionCount, setQuestionCount] = useState(5);
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [interviewMode, setInterviewMode] = useState<'VOICE_AND_TEXT' | 'TEXT_ONLY'>('VOICE_AND_TEXT');

  const [answerText, setAnswerText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(20 * 60);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finishingTimedOutInterviewRef = useRef(false);

  const currentQ = activeInterview?.questions[activeInterview?.currentQuestionIndex || 0];
  const report = selectedHistorySession?.report || activeInterview?.report;
  const displaySession = selectedHistorySession || activeInterview;

  useEffect(() => {
    if (!activeInterview || activeInterview.report) return;
    const timer = setInterval(() => {
      setSecondsLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeInterview?.id, activeInterview?.report]);

  useEffect(() => {
    finishingTimedOutInterviewRef.current = false;
  }, [activeInterview?.id]);

  useEffect(() => {
    if (activeInterview && !activeInterview.report && secondsLeft === 0) {
      if (finishingTimedOutInterviewRef.current) return;
      finishingTimedOutInterviewRef.current = true;
      void finishAiInterviewEarly().catch(error => {
        finishingTimedOutInterviewRef.current = false;
        setVoiceNotice(error instanceof Error ? error.message : 'The interview could not be saved.');
      });
    }
  }, [activeInterview, secondsLeft, finishAiInterviewEarly]);

  useEffect(() => () => {
    recognitionRef.current?.stop();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (activeInterview && !activeInterview.report && currentQ && speechEnabled && activeInterview.interviewMode !== 'TEXT_ONLY') {
      const utterance = new SpeechSynthesisUtterance(currentQ.questionText);
      utterance.rate = 1.0;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  }, [currentQ?.id, activeInterview?.currentQuestionIndex, speechEnabled]);

  const toggleVoiceRecording = () => {
    if (typeof window === 'undefined') return;
    const speechWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceNotice('Speech recognition is not available in this browser. You can still type your answer.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.onstart = () => setIsListening(true);
      recognition.onresult = event => {
        const transcript = Array.from(event.results)
          .map((result: ArrayLike<{ transcript: string }>) => result[0]?.transcript || '')
          .join(' ')
          .trim();
        setAnswerText(transcript);
        setVoiceNotice(null);
      };
      recognition.onerror = event => {
        setVoiceNotice(`Voice transcription could not continue${event.error ? ` (${event.error})` : ''}. You can type your answer instead.`);
        setIsListening(false);
        recognitionRef.current = null;
      };
      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };
      recognition.start();
      setVoiceNotice(null);
    } catch (error) {
      setIsListening(false);
      recognitionRef.current = null;
      setVoiceNotice(error instanceof Error ? error.message : 'Unable to start voice transcription.');
    }
  };

  const handleStart = async () => {
    setSelectedHistorySession(null);
    setSecondsLeft(durationMinutes * 60);
    try {
      await startAiInterview(interviewCategory, technology, difficulty, {
        jobRole,
        experienceLevel,
        interviewMode,
        durationMinutes,
        questionCount
      });
      setVoiceNotice(null);
    } catch (error) {
      setVoiceNotice(error instanceof Error ? error.message : 'The interview could not be started.');
    }
  };

  const handleSubmitAnswer = async () => {
    const finalAnswer = answerText.trim();
    if (!currentQ || !activeInterview || !finalAnswer) return;
    recognitionRef.current?.stop();
    try {
      const updated = await answerAiQuestion(currentQ.id, finalAnswer, finalAnswer);
      setAnswerText('');
      setIsListening(false);
      setVoiceNotice(null);

      if (updated.status === 'Completed') {
        try {
          confetti({ particleCount: 100, spread: 90, origin: { y: 0.6 } });
        } catch {}
      }
    } catch (error) {
      setVoiceNotice(error instanceof Error ? error.message : 'Your answer could not be saved.');
    }
  };

  const handleInstantFinish = async () => {
    recognitionRef.current?.stop();
    try {
      await finishAiInterviewEarly();
      setVoiceNotice(null);
      try {
        confetti({ particleCount: 100, spread: 90, origin: { y: 0.6 } });
      } catch {}
    } catch (error) {
      setVoiceNotice(error instanceof Error ? error.message : 'The interview could not be completed.');
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const activeRubric = interviewCategory === 'Non-Technical' ? DEFAULT_NON_TECH_RUBRIC : DEFAULT_TECHNICAL_RUBRIC;
  const previousQuestionWithFeedback = activeInterview?.questions
    .slice(0, activeInterview.currentQuestionIndex)
    .reverse()
    .find(q => q.feedback);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5 flex-wrap">
            <span>IntelSkill AI Interview Studio</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200 font-bold">
              Voice + Adaptive Follow-Ups
            </span>
          </h1>
          <p className="text-xs text-slate-500">
            Interactive AI mock interviews with adaptive follow-up questions, weighted rubric scoring, and longitudinal progress tracking
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white p-1 rounded-2xl border border-slate-200 shadow-xs">
          <button
            onClick={() => {
              setActiveView('studio');
              setSelectedHistorySession(null);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeView === 'studio' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Interview Studio
          </button>
          <button
            onClick={() => setActiveView('history')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeView === 'history' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History ({interviewHistory.length})</span>
          </button>
        </div>
      </div>

      {/* History & Progress Comparison Tab */}
      {activeView === 'history' && !selectedHistorySession && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900">Previous Interview Attempts & Score Progression</h2>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                {interviewHistory.length} Completed Sessions
              </span>
            </div>

            {interviewHistory.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">No interview attempts recorded yet.</div>
            ) : (
              <div className="space-y-3">
                {interviewHistory.map(sess => (
                  <div
                    key={sess.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-blue-300 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">{sess.jobRole || `${sess.technology} Developer`}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                          {sess.technology} · {sess.difficulty}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">{sess.startedAt || 'Recent'}</span>
                      </div>
                      <p className="text-xs text-slate-600">{sess.report?.summary}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-[10px] uppercase font-bold text-slate-400">Overall</div>
                        <div className="text-xl font-black text-emerald-700">{sess.report?.overallScore ?? 80}%</div>
                      </div>
                      <button
                        onClick={() => setSelectedHistorySession(sess)}
                        className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                      >
                        View Report
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Setup Screen */}
      {activeView === 'studio' && !activeInterview && !report && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-6">
          <div className="flex items-start justify-between flex-wrap gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-500/25 text-white">
                <Bot className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900">Configure Your AI Interview Session</h2>
                <p className="text-xs text-slate-500">
                  Adaptive technical & HR mock interviews with dynamic follow-up probes and rubric-weighted reporting
                </p>
                <p className="mt-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] leading-relaxed text-blue-900">
                  Practice scoring uses a local response rubric, not a live generative AI model. Voice transcription is handled by your browser/provider. Scores assess submitted answers only and do not measure personality or predict hiring outcomes.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Interview Category</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Technical', 'Technical + Behavioral', 'Non-Technical'] as const).map(cat => (
                    <button
                      key={cat}
                      onClick={() => {
                        setInterviewCategory(cat);
                        if (cat === 'Non-Technical') {
                          setJobRole(NON_TECHNICAL_ROLES[0]);
                          setTechnology('Communication');
                        } else if (!TECHNICAL_ROLES.includes(jobRole)) {
                          setJobRole(TECHNICAL_ROLES[0]);
                          setTechnology('Java');
                        }
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        interviewCategory === cat ? 'bg-blue-600 border-blue-600 text-white' : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Target Job Role</label>
                <select
                  value={jobRole}
                  onChange={e => setJobRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                >
                  {(interviewCategory === 'Non-Technical' ? NON_TECHNICAL_ROLES : [...TECHNICAL_ROLES, ...NON_TECHNICAL_ROLES]).map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Programming Language / Focus</label>
                <div className="flex flex-wrap gap-1.5">
                  {TECHNOLOGIES.map(tech => (
                    <button
                      key={tech}
                      onClick={() => setTechnology(tech)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                        technology === tech ? 'bg-blue-50 border-blue-600 text-blue-700 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      {tech}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Experience Level</label>
                  <select
                    value={experienceLevel}
                    onChange={e => setExperienceLevel(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                  >
                    {EXPERIENCE_LEVELS.map(ex => (
                      <option key={ex} value={ex}>{ex}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={e => setDifficulty(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                  >
                    {['Beginner', 'Intermediate', 'Advanced', 'Interview Level'].map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Questions</label>
                  <select
                    value={questionCount}
                    onChange={e => setQuestionCount(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                  >
                    {[3, 5, 8, 10].map(n => (
                      <option key={n} value={n}>{n} Prompts</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Duration</label>
                  <select
                    value={durationMinutes}
                    onChange={e => setDurationMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                  >
                    {[10, 15, 20, 30].map(m => (
                      <option key={m} value={m}>{m} Mins</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Mode</label>
                  <select
                    value={interviewMode}
                    onChange={e => setInterviewMode(e.target.value as 'VOICE_AND_TEXT' | 'TEXT_ONLY')}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                  >
                    <option value="VOICE_AND_TEXT">Voice + Text</option>
                    <option value="TEXT_ONLY">Text Only</option>
                  </select>
                </div>
              </div>

              {/* Configurable Evaluation Rubric Preview */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
                  <span>Evaluation Rubric Weights ({interviewCategory})</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px] text-slate-600 font-semibold">
                  <span>Technical: {activeRubric.technicalKnowledge}%</span>
                  <span>Problem-Solving: {activeRubric.problemSolving}%</span>
                  <span>Communication: {activeRubric.communicationSkills}%</span>
                  <span>Confidence: {activeRubric.confidenceAndClarity}%</span>
                  <span>Practical: {activeRubric.practicalUnderstanding}%</span>
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={handleStart}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold text-sm shadow-md shadow-blue-500/25 transition-all cursor-pointer"
          >
            Launch AI Interview Studio
          </button>
        </div>
      )}

      {/* Active Interactive Interview Room */}
      {activeView === 'studio' && activeInterview && !activeInterview.report && currentQ && (
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex-wrap gap-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Prompt {activeInterview.currentQuestionIndex + 1} of {activeInterview.questions.length}
              </span>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                currentQ.isFollowUp ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-blue-100 text-blue-800 border-blue-200'
              }`}>
                {currentQ.isFollowUp ? 'DYNAMIC FOLLOW-UP' : currentQ.category}
              </span>
              <span className="text-xs text-slate-500 font-mono font-semibold">
                {activeInterview.jobRole} · {activeInterview.technology}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700 font-mono text-xs font-bold flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-blue-600" /> {formatTimer(secondsLeft)}
              </span>
              <button
                onClick={handleInstantFinish}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Finish & Score</span>
              </button>
              <button
                onClick={() => {
                  const enabled = !speechEnabled;
                  if (!enabled) {
                    window.speechSynthesis.cancel();
                    setIsSpeaking(false);
                  }
                  setSpeechEnabled(enabled);
                }}
                className={`p-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                  speechEnabled ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-slate-100 border-slate-200 text-slate-500'
                }`}
              >
                {speechEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {previousQuestionWithFeedback && (
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
              <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Rubric Note on Previous Response ({previousQuestionWithFeedback.responseScore}%): </span>
                <span>{previousQuestionWithFeedback.feedback}</span>
              </div>
            </div>
          )}

          {/* AI Question Card */}
          <div className="rounded-3xl border border-blue-200 bg-white p-7 shadow-sm space-y-5 text-center">
            <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center border-2 ${
              isSpeaking ? 'border-blue-500 bg-blue-50 animate-pulse' : 'border-slate-200 bg-slate-50'
            }`}>
              <Bot className="w-8 h-8 text-blue-600" />
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-widest text-blue-600">
                {currentQ.isFollowUp ? 'Adaptive Follow-Up Probe' : isSpeaking ? 'Interviewer Voice' : 'Practice Interview Question'}
              </div>
              <h2 className="text-lg md:text-xl font-bold text-slate-900 leading-snug max-w-2xl mx-auto">
                “{currentQ.questionText}”
              </h2>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3 text-left">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Your Response (Voice or Text)</label>
                {activeInterview.interviewMode !== 'TEXT_ONLY' && (
                  <button
                    type="button"
                    onClick={toggleVoiceRecording}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isListening ? 'bg-rose-600 text-white animate-pulse' : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200'
                    }`}
                  >
                    {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{isListening ? 'Stop Listening' : 'Answer via Microphone'}</span>
                  </button>
                )}
              </div>

              <textarea
                rows={4}
                placeholder="Explain your reasoning clearly using concrete architectural examples and Big-O trade-offs..."
                value={answerText}
                onChange={e => setAnswerText(e.target.value)}
                className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 resize-none"
              />
              {voiceNotice && <p role="status" className="text-[11px] text-amber-700">{voiceNotice}</p>}
              <p className="text-[10px] leading-relaxed text-slate-400">
                Voice transcription may be processed by your browser or its speech provider. Only the transcript is included in this practice report.
              </p>

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-mono">
                  {answerText.trim() ? `${answerText.trim().split(/\s+/).length} words` : '0 words'}
                </span>
                <button
                  onClick={handleSubmitAnswer}
                  disabled={!answerText.trim() || isListening}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-extrabold shadow-xs cursor-pointer"
                >
                  <span>Submit Response</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Report View */}
      {report && displaySession && (
        <div className="space-y-6 animate-in fade-in duration-500">
          {selectedHistorySession && (
            <button
              onClick={() => setSelectedHistorySession(null)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
            >
              ← Back to Interview History
            </button>
          )}

          <div className="rounded-3xl border border-emerald-200 bg-white p-6 md:p-8 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold uppercase tracking-widest">
                <Award className="w-3.5 h-3.5" />
                <span>{report.recommendation}</span>
              </div>
              <h2 className="text-2xl font-black text-slate-900">
                {report.candidateName} — {report.jobRole || report.technology} Report
              </h2>
              <p className="text-xs text-slate-600 max-w-xl leading-relaxed">{report.summary}</p>
            </div>

            <div className="text-center p-5 rounded-3xl bg-slate-50 border border-slate-200 shrink-0">
              <div className="text-4xl font-black text-emerald-700">{report.overallScore}%</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1">Weighted Practice Score</div>
              <div className="text-[10px] font-semibold text-slate-500 mt-1">
                {report.responseCoveragePercent ?? 100}% response coverage
              </div>
            </div>
          </div>

          {report.assessmentMethod && (
            <p className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs leading-relaxed text-blue-900">
              {report.assessmentMethod}
            </p>
          )}

          {/* Weighted Dimension Breakdown */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: 'Technical (35%)', score: report.technicalScore, color: 'text-blue-700' },
              { label: 'Problem Solving (20%)', score: report.problemSolvingScore, color: 'text-indigo-700' },
              { label: 'Communication (20%)', score: report.communicationScore, color: 'text-emerald-700' },
              { label: 'Response Clarity (10%)', score: report.clarityScore, color: 'text-amber-700' },
              { label: 'Practical (15%)', score: report.practicalScore ?? report.clarityScore, color: 'text-purple-700' }
            ].map((item, i) => (
              <div key={i} className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <div className="text-[11px] font-bold text-slate-500">{item.label}</div>
                <div className={`text-2xl font-black mt-1 ${item.color}`}>{item.score}%</div>
              </div>
            ))}
          </div>

          {/* Strengths, Improvements & Suggested Topics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-6 rounded-3xl bg-emerald-50/40 border border-emerald-200 space-y-2.5">
              <h3 className="text-sm font-black text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Key Strengths
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {report.strengths.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="p-6 rounded-3xl bg-amber-50/40 border border-amber-200 space-y-2.5">
              <h3 className="text-sm font-black text-amber-800 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" /> Improvement Recommendations
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {report.areasToImprove.map((a, i) => (
                  <li key={i}>• {a}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Question-Wise Performance */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3 shadow-xs">
            <h3 className="text-sm font-black text-slate-900">Question-by-Question Review</h3>
            {displaySession.questions.map((q, idx) => (
              <div key={q.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">
                    Q{idx + 1}. {q.questionText}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 font-bold shrink-0">
                    {q.responseScore ? `${q.responseScore}%` : 'Skipped'}
                  </span>
                </div>
                {q.studentResponse && (
                  <div className="text-slate-600">
                    <strong>Your Answer:</strong> {q.studentResponse}
                  </div>
                )}
                {q.feedback && (
                  <div className="text-emerald-700 font-medium">
                    <strong>Rubric feedback:</strong> {q.feedback}
                  </div>
                )}
                {q.idealAnswer && (
                  <div className="text-indigo-700 bg-indigo-50/70 p-2 rounded-xl border border-indigo-100">
                    <strong>Model Reference:</strong> {q.idealAnswer}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            <button
              onClick={() => {
                setSelectedHistorySession(null);
                resetActiveInterview();
                setActiveView('studio');
              }}
              className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-md cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Start New Interview Session</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
