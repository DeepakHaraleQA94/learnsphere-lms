'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLMS } from '@/lib/store';
import { getClassStartTimestamp } from '@/lib/classTime';
import { Video, Calendar, User, ExternalLink, Bell, FileText, CheckCircle2, Repeat } from 'lucide-react';

export default function LiveClassesView() {
  const router = useRouter();
  const { classes, currentUser, activeContextId, markClassAttendance } = useLMS();
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Live' | 'Scheduled' | 'Completed'>('All');
  const [currentTime, setCurrentTime] = useState<number | null>(null);

  React.useEffect(() => {
    const updateTime = () => setCurrentTime(Date.now());
    const initialUpdate = window.setTimeout(updateTime, 0);
    const refreshInterval = window.setInterval(updateTime, 60_000);
    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(refreshInterval);
    };
  }, []);

  const membership = currentUser.memberships?.find(item =>
    item.instituteId === activeContextId && item.roleInInstitute === 'STUDENT' && item.status === 'Active'
  );
  const studentBatch = membership?.batch || currentUser.batch;
  const visibleClasses = classes.filter(cls => {
    const matchesStudentBatch = !cls.batch || cls.batch === 'All' || (studentBatch && cls.batch === studentBatch);
    if (!matchesStudentBatch || cls.status === 'Cancelled') return false;
    if (cls.status === 'Completed') return true;
    if (currentTime === null) return false;
    const start = getClassStartTimestamp(cls.date, cls.time);
    if (start === null) return false;
    const end = start + Math.max(0, cls.durationMinutes) * 60_000;
    return cls.status === 'Live'
      ? currentTime < end
      : (cls.status === 'Scheduled' || cls.status === 'Rescheduled') && end > currentTime;
  });
  const filtered = visibleClasses.filter(c => statusFilter === 'All' || c.status === statusFilter);

  const handleJoinClass = (clsId: string, link: string, trackAttendance = true) => {
    const liveClass = classes.find(item => item.id === clsId);
    if (liveClass?.meetingPlatform === 'LearnSphere Live') {
      if (trackAttendance) {
        markClassAttendance(clsId, currentUser.id, `${currentUser.firstName} ${currentUser.lastName}`, 'Joined');
      }
      router.push(`/classroom/${encodeURIComponent(clsId)}`);
      return;
    }
    let meetingUrl: URL;
    try {
      meetingUrl = new URL(link);
    } catch {
      return;
    }
    if (meetingUrl.protocol !== 'https:') return;
    if (trackAttendance) {
      markClassAttendance(clsId, currentUser.id, `${currentUser.firstName} ${currentUser.lastName}`, 'Joined');
    }
    window.open(meetingUrl.toString(), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Live Classroom Hub</h1>
          <p className="text-xs text-slate-500">
            Private LearnSphere Live classrooms or external meeting links, with batch-scoped attendance and authorized recordings
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-white p-1 rounded-xl border border-slate-200 text-xs font-bold">
            {(['list', 'calendar'] as const).map(m => (
              <button
                key={m}
                onClick={() => setViewMode(m)}
                className={`px-3 py-1 rounded-lg capitalize cursor-pointer ${viewMode === m ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
              >
                {m === 'list' ? 'Cards View' : 'Schedule View'}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'All' | 'Live' | 'Scheduled' | 'Completed')}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700"
          >
            {(['All', 'Live', 'Scheduled', 'Completed'] as const).map(s => (
              <option key={s} value={s}>{s} Classes</option>
            ))}
          </select>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-black text-slate-900">Weekly Class Timetable</h2>
          <div className="space-y-2.5">
            {filtered.length === 0 && (
              <p className="rounded-2xl bg-slate-50 p-6 text-center text-xs text-slate-500">No current or upcoming classes match this filter.</p>
            )}
            {filtered.map(cls => (
              <div key={cls.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className="px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 font-mono font-bold text-center min-w-[100px]">
                    <div>{cls.date}</div>
                    <div className="text-[10px]">{cls.time}</div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{cls.topic}</div>
                    <div className="text-slate-500">
                      {cls.courseName} · Tutor: <strong>{cls.tutorName}</strong> · {cls.meetingPlatform}
                    </div>
                  </div>
                </div>
                {cls.meetingLink && (
                  <button
                    onClick={() => handleJoinClass(cls.id, cls.status === 'Completed' && cls.recordingUrl ? cls.recordingUrl : cls.meetingLink, cls.status !== 'Completed')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <span>{cls.status === 'Completed' ? 'Open Recording' : 'Join Class'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.length === 0 && (
            <p className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              No current or upcoming classes match this filter.
            </p>
          )}
          {filtered.map(cls => {
            const myAtt = cls.attendance?.find(a => a.studentId === currentUser.id);
            return (
              <div
                key={cls.id}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-all group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3 gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200 truncate">
                      {cls.courseName}
                    </span>
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                      cls.status === 'Live'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 animate-pulse'
                        : cls.status === 'Scheduled'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {cls.status}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                    {cls.topic}
                  </h3>

                  <p className="text-xs text-slate-600 mt-2 line-clamp-2">
                    {cls.description || 'Hands-on live engineering session with live Q&A.'}
                  </p>

                  {cls.classNotes && (
                    <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span>{cls.classNotes}</span>
                    </div>
                  )}

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-2"><User className="w-3.5 h-3.5 text-blue-600" /> Tutor: <strong className="text-slate-800">{cls.tutorName}</strong></div>
                    <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5 text-slate-400" /> {cls.date} · {cls.time} ({cls.durationMinutes}m)</div>
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="flex items-center gap-1.5 text-slate-700 font-mono"><Video className="w-3.5 h-3.5 text-emerald-600" /> {cls.meetingPlatform}</span>
                      {cls.recurring && cls.recurring !== 'None' && (
                        <span className="text-indigo-600 flex items-center gap-1"><Repeat className="w-3 h-3" /> {cls.recurring}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                  {myAtt && (
                    <div className="text-[11px] font-bold text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Attendance Logged: {myAtt.status} ({myAtt.joinedAt})
                    </div>
                  )}
                  {cls.status !== 'Cancelled' && cls.meetingLink && (
                    <button
                      onClick={() => handleJoinClass(cls.id, cls.status === 'Completed' && cls.recordingUrl ? cls.recordingUrl : cls.meetingLink, cls.status !== 'Completed')}
                      className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-white font-bold text-xs shadow-xs cursor-pointer ${
                        cls.status === 'Completed' ? 'bg-slate-800 hover:bg-slate-900' : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      <span>{cls.status === 'Completed' ? 'Watch Authorized Recording' : `Join via ${cls.meetingPlatform}`}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {!cls.meetingLink && cls.status !== 'Cancelled' && (
                    <div className="rounded-xl bg-amber-50 px-3 py-2 text-center text-[11px] font-semibold text-amber-800">
                      The institute has not added a meeting link yet.
                    </div>
                  )}
                  {cls.reminderSent && cls.status === 'Scheduled' && (
                    <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                      <Bell className="w-3 h-3 text-blue-500" /> Automatic reminder active
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
