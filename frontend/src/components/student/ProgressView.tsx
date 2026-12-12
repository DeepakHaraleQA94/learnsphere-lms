'use client';

import React from 'react';
import { useLMS } from '@/lib/store';
import {
  BookOpen,
  Video,
  FileText,
  CheckSquare,
  Code2,
  Bot,
  Sparkles
} from 'lucide-react';

export default function ProgressView() {
  const { currentUser } = useLMS();

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Student Learning Progress</h1>
        <p className="text-xs text-slate-500">
          Holistic overview of learning journey, coding practices, and mock interview performance
        </p>
      </div>

      {/* Overall Progress Giant Card (Section 19 requirement) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>Learner Velocity & Mastery</span>
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">Overall Learning Progress</h2>
          </div>
          <div className="text-3xl sm:text-4xl font-black text-emerald-700 font-mono">
            78%
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden border border-slate-200 p-0.5">
          <div
            className="bg-gradient-to-r from-blue-600 to-emerald-500 h-full rounded-full transition-all duration-1000 shadow-xs"
            style={{ width: '78%' }}
          />
        </div>
      </div>

      {/* Metrics Grid (Exact Section 19 requirement) */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {/* Courses Completed: 4/6 */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Courses Completed</span>
            <BookOpen className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">4 / 6</div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
            <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: '66%' }} />
          </div>
        </div>

        {/* Classes Attended: 42/50 */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Classes Attended</span>
            <Video className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">42 / 50</div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
            <div className="bg-emerald-600 h-1.5 rounded-full" style={{ width: '84%' }} />
          </div>
        </div>

        {/* Assignments: 18/20 */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Assignments</span>
            <FileText className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">18 / 20</div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
            <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: '90%' }} />
          </div>
        </div>

        {/* Tests Passed: 12/15 */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Tests Passed</span>
            <CheckSquare className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">12 / 15</div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
            <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: '80%' }} />
          </div>
        </div>

        {/* Coding Problems: 86 */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Coding Problems</span>
            <Code2 className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">86 Solved</div>
          <div className="text-[10px] text-emerald-700 font-bold">Easy: 45 • Med: 35 • Hard: 6</div>
        </div>

        {/* AI Interviews: 4 */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">AI Interviews</span>
            <Bot className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">4 Completed</div>
          <div className="text-[10px] text-blue-700 font-bold">Average Score: 81%</div>
        </div>
      </div>
    </div>
  );
}
