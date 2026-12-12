'use client';

import React from 'react';
import { useLMS } from '@/lib/store';
import { getClassStartTimestamp } from '@/lib/classTime';
import {
  Play,
  Video,
  FileText,
  CheckSquare,
  Bot,
  ArrowRight,
  Sparkles,
  Code2,
  Briefcase
} from 'lucide-react';
import { DashboardHero, DashboardMetricCard } from '@/components/shared/DashboardPrimitives';

interface StudentDashboardProps {
  onNavigate: (tabId: string) => void;
}

export default function StudentDashboard({ onNavigate }: StudentDashboardProps) {
  const {
    currentUser,
    activeContextId,
    courses,
    enrolledCourseIds,
    completedModulesByCourse,
    classes,
    markClassAttendance,
    assignments,
    tests,
    testResults,
    jobOpenings,
    jobApplications
  } = useLMS();
  const [currentTime, setCurrentTime] = React.useState<number | null>(null);

  React.useEffect(() => {
    const updateTime = () => setCurrentTime(Date.now());
    const initialUpdate = window.setTimeout(updateTime, 0);
    const refreshInterval = window.setInterval(updateTime, 60_000);
    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(refreshInterval);
    };
  }, []);

  const activeCourse = courses.find(course => course.status === 'Active' && enrolledCourseIds.includes(course.id));
  const completedModules = activeCourse
    ? (completedModulesByCourse[activeCourse.id] || []).filter(module => activeCourse.modules.includes(module)).length
    : 0;
  const courseProgress = activeCourse
    ? Math.round((completedModules / Math.max(1, activeCourse.modules.length)) * 100)
    : 0;
  const membership = currentUser.memberships?.find(item =>
    item.instituteId === activeContextId && item.roleInInstitute === 'STUDENT' && item.status === 'Active'
  );
  const studentBatch = membership?.batch || currentUser.batch;
  const upcomingClasses = classes.filter(c => {
    if (currentTime === null) return false;
    const start = getClassStartTimestamp(c.date, c.time);
    if (start === null) return false;
    const end = start + Math.max(0, c.durationMinutes) * 60_000;
    const isInTimeWindow = (c.status === 'Live' && currentTime >= start && currentTime < end) ||
      (c.status === 'Scheduled' && start > currentTime);
    return isInTimeWindow &&
      (!c.batch || c.batch === 'All' || (studentBatch && c.batch === studentBatch));
  }).slice(0, 3);
  const pendingAssignments = assignments.filter(a => !a.submissions.some(s => s.studentId === currentUser.id)).length;
  const assignedExams = tests.filter(test => (test.category || 'Exam') === 'Exam');
  const pendingExams = assignedExams.filter(test =>
    !testResults.some(result => result.testId === test.id && result.studentId === currentUser.id)
  ).length;
  const completedExams = assignedExams.length - pendingExams;
  const activeJobs = jobOpenings.filter(j => j.status === 'Active').length;
  const myApps = jobApplications.filter(a => a.studentId === currentUser.id).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <DashboardHero
        eyebrow="IntelSkill · Registration → Learning → Placement"
        title={`Welcome back, ${currentUser.firstName}`}
        description="Build course progress, practice in CodeLab and AI Interview Studio, and explore opportunities shared with learners."
        icon={Sparkles}
        tone="teal"
        aside={
          <div className="space-y-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">Career board</p>
              <p className="mt-1 text-3xl font-black text-white">{activeJobs}<span className="ml-2 text-sm font-semibold text-white/70">open roles</span></p>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-xs text-white/70">Applications submitted</span>
              <span className="text-lg font-black text-white">{myApps}</span>
            </div>
            <button type="button" onClick={() => onNavigate('careers')} className="w-full rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-blue-900 transition-colors hover:bg-blue-50">
              Explore opportunities
            </button>
          </div>
        }
      >
        <div className="max-w-2xl rounded-2xl border border-white/15 bg-white/[0.08] p-4 backdrop-blur">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="text-xs font-bold text-white/75">{activeCourse ? 'Active learning track' : 'Course catalog'}</span>
            {activeCourse && <span className="rounded-full bg-white/15 px-2.5 py-1 font-mono text-[11px] font-black text-white">{courseProgress}% complete</span>}
          </div>
          {activeCourse ? (
            <>
              <div className="mb-2 text-sm font-bold text-white">{activeCourse.name}</div>
              <div className="h-2 overflow-hidden rounded-full bg-black/25">
                <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-emerald-300 transition-[width]" style={{ width: `${courseProgress}%` }} />
              </div>
            </>
          ) : (
            <p className="text-xs font-medium text-white/80">You are not enrolled in a course yet. Courses published for your institute will appear in the catalog.</p>
          )}
          <div className="mt-3.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate(activeCourse ? 'my-learning' : 'courses')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-blue-900 transition-colors hover:bg-blue-50"
            >
              <span>{activeCourse ? 'Continue Learning' : 'Browse Courses'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('practice')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-slate-950/30 px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-slate-950/50"
            >
              <Code2 className="h-3.5 w-3.5 text-cyan-300" />
              <span>Open CodeLab</span>
            </button>
          </div>
        </div>
      </DashboardHero>

      {/* Upcoming Classes & Action Pillars */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                <Video className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 leading-tight">Upcoming & Live Classes</h2>
                <p className="text-xs text-slate-500">In-app LearnSphere Live and external provider sessions</p>
              </div>
            </div>
            <button onClick={() => onNavigate('live-classes')} className="text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer">
              View All
            </button>
          </div>

          <div className="space-y-3">
            {upcomingClasses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <p className="text-sm font-bold text-slate-800">You are all caught up.</p>
                <p className="mt-1 text-xs text-slate-500">Upcoming classes for your courses will appear here.</p>
                <button type="button" onClick={() => onNavigate('live-classes')} className="mt-3 text-xs font-bold text-blue-700 hover:text-blue-800">
                  View class schedule
                </button>
              </div>
            ) : upcomingClasses.map(item => (
              <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl bg-slate-50 hover:bg-blue-50/50 border border-slate-200/80 gap-4">
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="px-3 py-2 rounded-xl bg-white border border-slate-200 font-mono text-center shrink-0">
                    <div className="text-xs font-extrabold text-blue-700">{item.time}</div>
                    <div className="text-[10px] text-slate-500 uppercase font-semibold">{item.meetingPlatform}</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-800">{item.topic}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Tutor: <strong className="text-slate-700">{item.tutorName}</strong> · {item.date} · {item.durationMinutes}m
                    </div>
                  </div>
                </div>
                {item.meetingPlatform === 'LearnSphere Live' || item.meetingLink.startsWith('https://') ? (
                  <a
                    href={item.meetingPlatform === 'LearnSphere Live' ? `/classroom/${encodeURIComponent(item.id)}` : item.meetingLink}
                    target={item.meetingPlatform === 'LearnSphere Live' ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    onClick={() => markClassAttendance(item.id, currentUser.id, `${currentUser.firstName} ${currentUser.lastName}`, 'Joined')}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold self-end sm:self-center"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>{item.meetingPlatform === 'LearnSphere Live' ? 'Join Classroom' : 'Join Class'}</span>
                  </a>
                ) : (
                  <span className="self-end rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800 sm:self-center">Meeting link pending</span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3.5">
          <DashboardMetricCard compact label="Assignments" value={pendingAssignments} hint="Pending submissions" icon={FileText} tone="amber" onClick={() => onNavigate('assignments')} />
          <DashboardMetricCard compact label="Examinations" value={pendingExams} hint={`${completedExams} attempts completed`} icon={CheckSquare} tone="blue" onClick={() => onNavigate('tests')} />
          <DashboardMetricCard compact label="Interview practice" value="Practice" hint="Prepare and review your responses" icon={Bot} tone="violet" onClick={() => onNavigate('ai-interview')} />
          <DashboardMetricCard compact label="Career opportunities" value={activeJobs} hint={`${myApps} applications submitted`} icon={Briefcase} tone="emerald" onClick={() => onNavigate('careers')} />
        </div>
      </div>

      {/* Skill Mastery */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Learning milestones</h2>
            <p className="text-xs text-slate-500">Course completion based on modules marked complete.</p>
          </div>
          {activeCourse && <span className="w-fit rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">{completedModules} of {activeCourse.modules.length} modules complete</span>}
        </div>
        {activeCourse ? (
          <div className="space-y-3">
            {activeCourse.modules.map((module, index) => {
              const isComplete = (completedModulesByCourse[activeCourse.id] || []).includes(module);
              return (
                <div key={module} className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black ${isComplete ? 'bg-emerald-100 text-emerald-700' : 'bg-white text-slate-500 ring-1 ring-slate-200'}`}>
                    {isComplete ? <CheckSquare className="h-4 w-4" /> : String(index + 1).padStart(2, '0')}
                  </span>
                  <span className={`min-w-0 flex-1 text-xs font-semibold ${isComplete ? 'text-slate-900' : 'text-slate-600'}`}>{module}</span>
                  <span className={`text-[10px] font-bold uppercase tracking-wide ${isComplete ? 'text-emerald-700' : 'text-slate-400'}`}>{isComplete ? 'Complete' : 'In progress'}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
            Enroll in a course to see your learning milestones here.
            <button type="button" onClick={() => onNavigate('courses')} className="ml-1 font-bold text-indigo-600 hover:text-indigo-700">Browse courses</button>
          </div>
        )}
      </div>
    </div>
  );
}
