'use client';

import React, { useState } from 'react';
import { useLMS } from '@/lib/store';
import { Course } from '@/types';
import { User, Clock, CheckCircle2, Play, Video, FolderTree, Code2, X, PlusCircle } from 'lucide-react';

interface MyCoursesViewProps {
  onNavigate?: (tabId: string) => void;
}

export default function MyCoursesView({ onNavigate }: MyCoursesViewProps) {
  const { courses, enrolledCourseIds, enrollInCourse } = useLMS();
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [scopeFilter, setScopeFilter] = useState<'ALL' | 'INSTITUTE' | 'INDEPENDENT' | 'PLATFORM'>('ALL');
  const [notice, setNotice] = useState<string | null>(null);

  const visibleCatalog = courses.filter(c => {
    if (c.status !== 'Active') return false;
    if (scopeFilter === 'ALL') return true;
    if (scopeFilter === 'INDEPENDENT') return c.instituteId === 'INDEPENDENT';
    if (scopeFilter === 'PLATFORM') return c.instituteId === 'SYSTEM';
    return c.instituteId !== 'INDEPENDENT' && c.instituteId !== 'SYSTEM';
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Course Catalog & Enrollments</h1>
          <p className="text-xs text-slate-500">
            Browse courses published for your active institute and platform-wide engineering tracks
          </p>
        </div>
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-2xl border border-slate-200 text-xs font-bold">
          {(['ALL', 'INSTITUTE', 'INDEPENDENT', 'PLATFORM'] as const).map(f => (
            <button
              key={f}
              onClick={() => setScopeFilter(f)}
              className={`px-3 py-1.5 rounded-xl cursor-pointer ${scopeFilter === f ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              {f === 'ALL' ? 'All' : f === 'INSTITUTE' ? 'Institute' : f === 'INDEPENDENT' ? 'Independent' : 'Platform'}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div role="status" className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs font-semibold text-blue-800">
          {notice}
        </div>
      )}

      {visibleCatalog.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
          <h2 className="text-sm font-bold text-slate-900">No published courses available</h2>
          <p className="text-xs text-slate-500 mt-1">
            Courses published by your institute will appear here. You can also check the Platform filter.
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {visibleCatalog.map(course => {
          const isEnrolled = enrolledCourseIds.includes(course.id);
          return (
            <div key={course.id} className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between group">
              <div>
                <div className="relative h-40 overflow-hidden">
                  <img src={course.thumbnail} alt={course.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-600 text-white">{course.code}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/90 text-slate-800">
                      {course.instituteId === 'INDEPENDENT' ? 'Independent' : course.instituteId === 'SYSTEM' ? 'Platform' : course.instituteId}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3">
                    <h3 className="text-base font-bold text-white leading-tight">{course.name}</h3>
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{course.description}</p>
                  <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2.5">
                    <span className="flex items-center gap-1"><User className="w-3.5 h-3.5 text-blue-600" /> {course.tutorName}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {course.duration}</span>
                  </div>
                </div>
              </div>

              <div className="p-5 pt-0 flex gap-2">
                {isEnrolled ? (
                  <button
                    onClick={() => setSelectedCourse(course)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Open Curriculum</span>
                  </button>
                ) : (
                  <>
                    <button
                      onClick={async () => {
                        try {
                          const enrolled = await enrollInCourse(course.id);
                          setNotice(enrolled ? `You are enrolled in ${course.name}.` : 'This course is not available in your active institute.');
                        } catch (error) {
                          setNotice(error instanceof Error ? error.message : 'Course enrollment failed.');
                        }
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Enroll Now</span>
                    </button>
                    <button
                      onClick={() => setSelectedCourse(course)}
                      className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      Syllabus
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      )}

      {selectedCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {selectedCourse.code} · {selectedCourse.duration}
                </span>
                <h2 className="text-lg font-black text-slate-900 mt-1">{selectedCourse.name}</h2>
                <p className="text-xs text-slate-500">Instructor: <strong>{selectedCourse.tutorName}</strong></p>
              </div>
              <button onClick={() => setSelectedCourse(null)} className="p-1.5 rounded-xl hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Course Modules</div>
              {selectedCourse.modules.map((mod, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{mod}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => { setSelectedCourse(null); onNavigate?.('live-classes'); }} className="p-2.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer">
                <Video className="w-3.5 h-3.5" /> Live Classes
              </button>
              <button onClick={() => { setSelectedCourse(null); onNavigate?.('materials'); }} className="p-2.5 rounded-xl bg-amber-50 text-amber-700 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer">
                <FolderTree className="w-3.5 h-3.5" /> Materials
              </button>
              <button onClick={() => { setSelectedCourse(null); onNavigate?.('practice'); }} className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer">
                <Code2 className="w-3.5 h-3.5" /> CodeLab
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
