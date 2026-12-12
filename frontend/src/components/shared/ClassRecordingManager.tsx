'use client';

import React, { useState } from 'react';
import type { OnlineClass } from '@/types';
import { ExternalLink, Link2 } from 'lucide-react';

interface ClassRecordingManagerProps {
  liveClass: OnlineClass;
  onSave: (classId: string, recordingUrl: string) => { success: boolean; message: string };
  onNotice: (message: string, type: 'success' | 'error') => void;
}

export default function ClassRecordingManager({ liveClass, onSave, onNotice }: ClassRecordingManagerProps) {
  const [recordingUrl, setRecordingUrl] = useState(liveClass.recordingUrl || '');

  if (liveClass.status !== 'Completed') {
    return <p className="text-[11px] text-slate-500">Complete this class before publishing its recording link.</p>;
  }

  const handlePublish = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onSave(liveClass.id, recordingUrl);
    onNotice(result.message, result.success ? 'success' : 'error');
  };

  const handleRemove = () => {
    const result = onSave(liveClass.id, '');
    if (result.success) setRecordingUrl('');
    onNotice(result.message, result.success ? 'success' : 'error');
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <form onSubmit={handlePublish} className="flex flex-col gap-2 sm:flex-row">
        <label className="min-w-0 flex-1">
          <span className="mb-1 block font-bold text-slate-700">Share recording link with students</span>
          <input
            required
            type="url"
            pattern="https://.*"
            maxLength={2048}
            value={recordingUrl}
            onChange={event => setRecordingUrl(event.target.value)}
            placeholder="Paste an HTTPS share link from Teams, Meet, Zoom, or your video host"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
          />
        </label>
        <button type="submit" className="inline-flex shrink-0 items-center justify-center gap-1.5 self-end rounded-xl bg-indigo-600 px-3 py-2 font-bold text-white hover:bg-indigo-700">
          <Link2 className="h-3.5 w-3.5" /> Publish link
        </button>
      </form>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
        Upload the video to your meeting provider or video host, then paste its HTTPS share link here. The LMS stores the link, not the video file. Check that students have permission to view it.
      </p>
      {liveClass.recordingUrl && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <a href={liveClass.recordingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-indigo-700 hover:text-indigo-900">
            Open current recording <ExternalLink className="h-3 w-3" />
          </a>
          <button type="button" onClick={handleRemove} className="font-bold text-rose-700 hover:text-rose-900">Remove link</button>
        </div>
      )}
    </div>
  );
}
