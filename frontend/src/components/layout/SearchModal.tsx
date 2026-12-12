'use client';

import React, { useState } from 'react';
import { useLMS } from '@/lib/store';
import { Search, X, BookOpen, Video, FileText, Code2, CheckSquare } from 'lucide-react';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tabId: string) => void;
}

export default function SearchModal({ isOpen, onClose, onNavigate }: SearchModalProps) {
  const { currentUser, courses, classes, materials, assignments, tests, problems } = useLMS();
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const q = query.toLowerCase().trim();
  const classesTabId = currentUser.role === 'INSTITUTE_ADMIN' ? 'classes' : 'live-classes';

  const filteredCourses = currentUser.role === 'SUPER_ADMIN'
    ? []
    : courses.filter(c => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q));
  const filteredClasses = classes.filter(c => c.topic.toLowerCase().includes(q) || c.courseName.toLowerCase().includes(q));
  const filteredMaterials = materials.filter(m => m.title.toLowerCase().includes(q) || m.topicName.toLowerCase().includes(q));
  const filteredAssignments = assignments.filter(a => a.title.toLowerCase().includes(q) || a.topic.toLowerCase().includes(q));
  const filteredProblems = problems.filter(p => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  const filteredTests = tests.filter(t => t.testName.toLowerCase().includes(q));

  const totalResults = q ? (filteredCourses.length + filteredClasses.length + filteredMaterials.length + filteredAssignments.length + filteredProblems.length + filteredTests.length) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        {/* Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-200">
          <Search className="w-5 h-5 text-blue-600 mr-3 shrink-0" />
          <input
            type="text"
            placeholder="Type to search courses, live classes, study materials, practice problems, tests..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 focus:outline-none font-medium"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
          {!q ? (
            <div className="text-center py-8 text-slate-500 text-xs">
              Try searching for <span className="text-blue-600 font-semibold cursor-pointer" onClick={() => setQuery('Spring Boot')}>"Spring Boot"</span>, <span className="text-blue-600 font-semibold cursor-pointer" onClick={() => setQuery('Java')}>"Java"</span>, or <span className="text-blue-600 font-semibold cursor-pointer" onClick={() => setQuery('Array')}>"Array"</span>
            </div>
          ) : totalResults === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs">
              No results found for "{query}". Try a different keyword.
            </div>
          ) : (
            <div className="space-y-3">
              {/* Courses */}
              {filteredCourses.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Courses</div>
                  {filteredCourses.map(c => (
                    <div
                      key={c.id}
                      onClick={() => { onNavigate('courses'); onClose(); }}
                      className="p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 cursor-pointer flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-slate-900">{c.name}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">{c.description}</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 font-semibold">{c.duration}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Classes */}
              {filteredClasses.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Live & Upcoming Classes</div>
                  {filteredClasses.map(cl => (
                    <div
                      key={cl.id}
                      onClick={() => { onNavigate(classesTabId); onClose(); }}
                      className="p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 cursor-pointer flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <Video className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-slate-900">{cl.topic}</div>
                          <div className="text-[11px] text-slate-500">{cl.courseName} • {cl.date} at {cl.time}</div>
                        </div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-200">
                        {cl.meetingPlatform}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Coding Problems */}
              {filteredProblems.length > 0 && currentUser.role === 'STUDENT' && (
                <div className="space-y-1.5">
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Coding Sandbox Problems</div>
                  {filteredProblems.map(p => (
                    <div
                      key={p.id}
                      onClick={() => { onNavigate('practice'); onClose(); }}
                      className="p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 cursor-pointer flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <Code2 className="w-4 h-4 text-cyan-600 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-slate-900">{p.title}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">{p.description}</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500">{p.difficulty}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Study Materials */}
              {filteredMaterials.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Study Materials & Notes</div>
                  {filteredMaterials.map(m => (
                    <div
                      key={m.id}
                      onClick={() => { onNavigate('materials'); onClose(); }}
                      className="p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 cursor-pointer flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-amber-600 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-slate-900">{m.title}</div>
                          <div className="text-[11px] text-slate-500">{m.topicName}</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 font-semibold">{m.size}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Assignments */}
              {filteredAssignments.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Assignments</div>
                  {filteredAssignments.map(a => (
                    <div
                      key={a.id}
                      onClick={() => { onNavigate('assignments'); onClose(); }}
                      className="p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 cursor-pointer flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-purple-600 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-slate-900">{a.title}</div>
                          <div className="text-[11px] text-slate-500">{a.topic} • Due {a.dueDate}</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 font-semibold">{a.maxMarks} Pts</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Assessments & Tests */}
              {filteredTests.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Assessments & Tests</div>
                  {filteredTests.map(t => (
                    <div
                      key={t.id}
                      onClick={() => { onNavigate('tests'); onClose(); }}
                      className="p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 cursor-pointer flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <CheckSquare className="w-4 h-4 text-rose-600 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-slate-900">{t.testName}</div>
                          <div className="text-[11px] text-slate-500">{t.courseName} • {t.durationMinutes} Mins</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 font-semibold">{t.maximumMarks} Marks</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
