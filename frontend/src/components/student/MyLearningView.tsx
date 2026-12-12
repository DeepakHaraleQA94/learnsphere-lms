'use client';

import React, { useState } from 'react';
import { useLMS } from '@/lib/store';
import { Award, CheckCircle2, Play, Video, FolderTree } from 'lucide-react';

export default function MyLearningView({ onNavigate }: { onNavigate?: (tab: string) => void }) {
  const { courses, enrolledCourseIds, completedModulesByCourse, toggleLessonCompletion } = useLMS();
  const [activeCourseId, setActiveCourseId] = useState<string | null>(enrolledCourseIds[0] || null);
  const [progressError, setProgressError] = useState<string | null>(null);

  const enrolledCourses = courses.filter(c => enrolledCourseIds.includes(c.id));
  const selectedCourse = enrolledCourses.find(c => c.id === activeCourseId) || enrolledCourses[0];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">My Learning & Certificates</h1>
          <p className="text-xs text-slate-500">
            Track module completion across your institute and independent enrollments and claim verified certificates
          </p>
        </div>
        {onNavigate && (
          <button
            onClick={() => onNavigate('courses')}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            Browse Course Catalog
          </button>
        )}
      </div>

      {progressError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {progressError}
        </div>
      )}

      {enrolledCourses.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-500">
          You are not enrolled in any courses yet. Browse the Course Catalog to enroll.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {enrolledCourses.map(course => {
              const done = completedModulesByCourse[course.id] || [];
              const pct = Math.round((done.length / Math.max(1, course.modules.length)) * 100);
              return (
                <div
                  key={course.id}
                  onClick={() => setActiveCourseId(course.id)}
                  className={`p-5 rounded-3xl border cursor-pointer transition-all space-y-3 ${
                    selectedCourse?.id === course.id
                      ? 'bg-blue-50/70 border-blue-400 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-blue-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {course.instituteId === 'INDEPENDENT' ? 'Independent' : course.instituteId === 'SYSTEM' ? 'Platform' : course.instituteId}
                    </span>
                    <span className="text-xs font-black text-blue-700">{pct}% Complete</span>
                  </div>
                  <h2 className="text-sm font-black text-slate-900">{course.name}</h2>
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {done.length} of {course.modules.length} modules completed · Tutor: {course.tutorName}
                  </div>
                </div>
              );
            })}
          </div>

          {selectedCourse && (
            <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                    {selectedCourse.code} · {selectedCourse.duration}
                  </span>
                  <h2 className="text-xl font-black text-slate-900 mt-1.5">{selectedCourse.name}</h2>
                  <p className="text-xs text-slate-600 mt-1">{selectedCourse.description}</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Interactive Module Checklist</div>
                {selectedCourse.modules.map(mod => {
                  const isDone = (completedModulesByCourse[selectedCourse.id] || []).includes(mod);
                  return (
                    <div
                      key={mod}
                      onClick={async () => {
                        try {
                          await toggleLessonCompletion(selectedCourse.id, mod);
                          setProgressError(null);
                        } catch (error) {
                          setProgressError(error instanceof Error ? error.message : 'Course progress could not be saved.');
                        }
                      }}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                        isDone ? 'bg-emerald-50/60 border-emerald-200' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-3 text-xs font-bold text-slate-800">
                        <CheckCircle2 className={`w-4 h-4 ${isDone ? 'text-emerald-600' : 'text-slate-300'}`} />
                        <span>{mod}</span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500">{isDone ? 'Completed' : 'Mark Complete'}</span>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                <button onClick={() => onNavigate?.('recorded')} className="p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer">
                  <Play className="w-3.5 h-3.5 text-blue-600" /> Recorded Lectures
                </button>
                <button onClick={() => onNavigate?.('materials')} className="p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer">
                  <FolderTree className="w-3.5 h-3.5 text-amber-600" /> Study Materials
                </button>
                <button onClick={() => onNavigate?.('live-classes')} className="p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer">
                  <Video className="w-3.5 h-3.5 text-emerald-600" /> Live Sessions
                </button>
              </div>

              {(() => {
                const doneCount = (completedModulesByCourse[selectedCourse.id] || []).length;
                const completedAll = doneCount >= selectedCourse.modules.length;
                return (
                  <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                    completedAll ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}>
                    <div className="flex items-center gap-3">
                      <Award className={`w-6 h-6 ${completedAll ? 'text-emerald-600' : 'text-slate-400'}`} />
                      <div className="text-xs">
                        <div className="font-bold">Course Completion Certificate</div>
                        <div className="text-[11px]">
                          {completedAll
                            ? `Earned! Credential ID: INTEL-${selectedCourse.code}-2026`
                            : `Complete remaining ${selectedCourse.modules.length - doneCount} module(s) to unlock certificate.`}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
