'use client';

import React, { useState } from 'react';
import { useLMS } from '@/lib/store';
import { ExternalLink, PlayCircle, FileText, Clock } from 'lucide-react';

function isDirectVideoUrl(value: string): boolean {
  try {
    const pathname = new URL(value).pathname.toLowerCase();
    return /\.(mp4|webm|ogg)$/.test(pathname);
  } catch {
    return false;
  }
}

export default function RecordedClassesView() {
  const { classes } = useLMS();
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [failedRecordingUrl, setFailedRecordingUrl] = useState<string | null>(null);
  const recordedList = classes.filter(cls =>
    cls.status === 'Completed' &&
    (cls.meetingPlatform === 'LearnSphere Live' || ((cls.isRecorded || !!cls.recordingUrl?.trim()) && !!cls.recordingUrl?.trim()))
  );
  const selectedClass = recordedList.find(cls => cls.id === selectedClassId) || recordedList[0] || null;
  const recordingUrl = selectedClass?.recordingUrl?.trim();
  const recordingFailed = !!recordingUrl && failedRecordingUrl === recordingUrl;
  const directVideo = !!recordingUrl && isDirectVideoUrl(recordingUrl);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Recorded Classes</h1>
        <p className="text-xs text-slate-500">Recordings, class notes, and attached resources when available</p>
      </div>

      {selectedClass ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="relative aspect-video bg-black flex items-center justify-center">
                {selectedClass.meetingPlatform === 'LearnSphere Live' ? (
                  <div className="max-w-md px-6 text-center">
                    <PlayCircle className="mx-auto mb-3 h-12 w-12 text-indigo-300" />
                    <p className="text-sm font-bold text-white">Private LearnSphere cloud recording</p>
                    <p className="mt-2 text-xs text-slate-300">Open the class page to check recording status and watch through a temporary secure link.</p>
                    <a href={`/classroom/${encodeURIComponent(selectedClass.id)}`} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700">
                      Open secure recording <PlayCircle className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ) : recordingUrl && directVideo && !recordingFailed ? (
                  <video
                    controls
                    className="w-full h-full object-cover"
                    onError={() => setFailedRecordingUrl(recordingUrl)}
                    onLoadedData={() => setFailedRecordingUrl(null)}
                    src={recordingUrl}
                  />
                ) : recordingUrl && !directVideo ? (
                  <div className="max-w-md px-6 text-center">
                    <PlayCircle className="mx-auto mb-3 h-12 w-12 text-indigo-300" />
                    <p className="text-sm font-bold text-white">Recording hosted by your meeting provider</p>
                    <p className="mt-2 text-xs text-slate-300">Open the secure link to watch. Your provider may ask you to sign in.</p>
                    <a href={recordingUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700">
                      Open recording <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ) : (
                  <p className="max-w-md px-6 text-center text-sm text-slate-300">
                    {recordingFailed
                      ? 'This video could not be loaded. Ask your tutor to verify the recording link.'
                      : 'No recording has been attached to this class yet.'}
                  </p>
                )}
              </div>

              <div className="p-6">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                    {selectedClass.courseName}
                  </span>
                  <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{selectedClass.durationMinutes} Minutes</span>
                  </span>
                </div>

                <h2 className="text-xl font-bold text-slate-900 mb-2">{selectedClass.topic}</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {selectedClass.classNotes || 'No class notes have been added.'}
                </p>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                    Lecture Resources & Practice Files
                  </h3>
                  {selectedClass.resources?.length ? (
                    <ul className="space-y-2">
                      {selectedClass.resources.map(resource => (
                        <li key={resource} className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                          <FileText className="h-4 w-4 shrink-0 text-rose-600" />
                          {resource}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">No class resources have been attached.</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Completed Class Archive ({recordedList.length})
            </h3>
            <div className="space-y-2">
              {recordedList.map(cls => {
                const active = selectedClass.id === cls.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => setSelectedClassId(cls.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                      active
                        ? 'bg-blue-50 border-blue-400 text-blue-900 shadow-xs font-semibold'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <PlayCircle className={`w-5 h-5 shrink-0 mt-0.5 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                    <span>
                      <span className="block text-xs font-bold leading-snug">{cls.topic}</span>
                      <span className="block text-[11px] text-slate-500 mt-1">
                        {cls.tutorName} · {cls.durationMinutes} mins
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No class recordings have been published for your courses yet.
        </div>
      )}
    </div>
  );
}
