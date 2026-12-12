'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  LiveKitRoom,
  RoomAudioRenderer,
  VideoConference,
  useRoomContext
} from '@livekit/components-react';
import { RoomEvent } from 'livekit-client';
import '@livekit/components-styles';
import { ArrowLeft, Circle, LoaderCircle, Radio, Video } from 'lucide-react';
import { useLMS, requestClassroomApi } from '@/lib/store';
import type { ClassroomJoinCredentials, ClassroomRecordingStatus } from '@/types';

export default function ClassroomPage() {
  const params = useParams<{ classId: string }>();
  const { currentUser, isLoggedIn } = useLMS();
  const sessionKey = isLoggedIn ? currentUser.id : 'signed-out';
  return <ClassroomSession key={`${params.classId}:${sessionKey}`} classId={params.classId} />;
}

function ClassroomSession({ classId }: { classId: string }) {
  const router = useRouter();
  const { classes, isLoggedIn, updateClassStatus } = useLMS();
  const liveClass = classes.find(item => item.id === classId);
  const [credentials, setCredentials] = useState<ClassroomJoinCredentials | null>(null);
  const [recording, setRecording] = useState<ClassroomRecordingStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshRecording = useCallback(async () => {
    const result = await requestClassroomApi<ClassroomRecordingStatus>(
      `/${encodeURIComponent(classId)}/recording`,
      { method: 'GET' }
    );
    setRecording(result);
    return result;
  }, [classId]);

  useEffect(() => {
    if (!isLoggedIn || !classId) return;
    let cancelled = false;
    void (async () => {
      try {
        const status = await requestClassroomApi<ClassroomRecordingStatus>(
          `/${encodeURIComponent(classId)}/recording`,
          { method: 'GET' }
        );
        if (cancelled) return;
        setError(null);
        setRecording(status);
        if (status.status === 'READY' || status.classStatus === 'Completed' || liveClass?.status === 'Completed') return;

        const access = await requestClassroomApi<ClassroomJoinCredentials>(
          `/${encodeURIComponent(classId)}/token`,
          { method: 'POST' }
        );
        if (cancelled) return;
        setCredentials(access);
        if (access.recordingStatus !== status.status) {
          setRecording(current => current ? { ...current, status: access.recordingStatus } : current);
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError instanceof Error ? requestError.message : 'The classroom could not be opened.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [classId, isLoggedIn, liveClass?.status]);

  useEffect(() => {
    if (recording?.status !== 'PROCESSING') return;
    const intervalId = window.setInterval(() => {
      refreshRecording().catch(requestError => {
        setError(requestError instanceof Error ? requestError.message : 'Recording status could not be refreshed.');
      });
    }, 5000);
    return () => window.clearInterval(intervalId);
  }, [recording?.status, refreshRecording]);

  const handleRecordingState = useCallback((status: ClassroomRecordingStatus) => {
    setRecording(status);
  }, []);

  const handleError = useCallback((message: string) => {
    setError(message);
  }, []);

  const endClass = async () => {
    setBusy(true);
    setError(null);
    try {
      if (recording?.status === 'RECORDING') {
        const stopped = await requestClassroomApi<ClassroomRecordingStatus>(
          `/${encodeURIComponent(classId)}/recording/stop`,
          { method: 'POST' }
        );
        setRecording(stopped);
      }
      const result = await updateClassStatus(classId, { status: 'Completed' });
      if (!result.success) throw new Error(result.message);
      setCredentials(null);
      await refreshRecording();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The class could not be ended.');
    } finally {
      setBusy(false);
    }
  };

  if (!isLoggedIn) {
    return <ClassroomMessage title="Sign in required" message="Sign in to your LearnSphere account before joining this classroom." onBack={() => router.push('/portal')} />;
  }

  if (loading) {
    return <ClassroomMessage title="Connecting to class" message="Verifying your class access and preparing the secure room." loading />;
  }

  if (recording?.status === 'READY' && recording.playbackUrl) {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-8 text-white sm:px-8">
        <div className="mx-auto max-w-6xl">
          <button type="button" onClick={() => router.push('/portal')} className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-slate-300 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back to LearnSphere
          </button>
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900 shadow-2xl">
            <div className="border-b border-white/10 p-5 sm:p-7">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-300">Private cloud recording</p>
              <h1 className="mt-2 text-2xl font-black">{liveClass?.topic || 'Recorded classroom'}</h1>
              <p className="mt-1 text-sm text-slate-400">{liveClass?.courseName || 'LearnSphere Live'} · Secure link expires after a short time</p>
            </div>
            <video
              controls
              playsInline
              preload="metadata"
              src={recording.playbackUrl}
              className="aspect-video w-full bg-black"
            />
          </div>
          {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
        </div>
      </main>
    );
  }

  if (recording?.classStatus === 'Completed' || liveClass?.status === 'Completed' || !credentials) {
    const message = recording?.status === 'PROCESSING'
      ? 'The recording is being finalized in private cloud storage. This page will update automatically.'
      : recording?.status === 'FAILED'
        ? 'The recording could not be finalized. Ask the instructor or administrator to check the recording service.'
        : liveClass?.status === 'Completed'
          ? 'This class has ended and no cloud recording is available.'
          : error || 'This classroom is not available for your account.';
    return (
      <ClassroomMessage
        title={recording?.status === 'PROCESSING' ? 'Recording is processing' : 'Classroom unavailable'}
        message={message}
        onBack={() => router.push('/portal')}
        error={error}
      />
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-300">LearnSphere Live</p>
            <h1 className="truncate text-base font-black sm:text-lg">{liveClass?.topic || 'Live classroom'}</h1>
            <p className="truncate text-xs text-slate-400">{liveClass?.courseName || 'Secure in-app class'} · {liveClass?.date || ''} {liveClass?.time || ''}</p>
          </div>
          {credentials.isInstructor && (
            <button
              type="button"
              disabled={busy}
              onClick={endClass}
              className="shrink-0 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/20 disabled:opacity-50"
            >
              {busy ? 'Ending…' : 'End class'}
            </button>
          )}
          {!credentials.isInstructor && (
            <button type="button" onClick={() => router.push('/portal')} className="shrink-0 rounded-xl border border-white/15 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-white/10">
              Leave
            </button>
          )}
        </header>

        <div className="flex flex-1 flex-col p-3 sm:p-5">
          <RecordingBanner status={recording?.status || credentials.recordingStatus} />
          {error && <p role="alert" className="mb-3 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
          <LiveKitRoom
            serverUrl={credentials.serverUrl}
            token={credentials.token}
            connect
            audio={false}
            video={false}
            options={{ adaptiveStream: true, dynacast: true }}
            data-lk-theme="default"
            className="flex min-h-[70vh] flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900"
          >
            <RecordingControls
              classId={classId}
              isInstructor={credentials.isInstructor}
              status={recording?.status || credentials.recordingStatus}
              onState={handleRecordingState}
              onError={handleError}
            />
            <div className="min-h-[65vh] flex-1">
              <VideoConference />
            </div>
            <RoomAudioRenderer />
          </LiveKitRoom>
        </div>
      </div>
    </main>
  );
}

function RecordingBanner({ status }: { status: ClassroomRecordingStatus['status'] }) {
  if (status === 'RECORDING') {
    return (
      <div role="status" className="mb-3 flex items-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-100">
        <Circle className="h-2.5 w-2.5 fill-current text-rose-400" /> This class is being recorded.
      </div>
    );
  }
  if (status === 'PROCESSING' || status === 'STARTING') {
    return (
      <div role="status" className="mb-3 flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-100">
        <LoaderCircle className="h-4 w-4 animate-spin" /> The cloud recording is being prepared.
      </div>
    );
  }
  return null;
}

function RecordingControls({
  classId,
  isInstructor,
  status,
  onState,
  onError
}: {
  classId: string;
  isInstructor: boolean;
  status: ClassroomRecordingStatus['status'];
  onState: (status: ClassroomRecordingStatus) => void;
  onError: (message: string) => void;
}) {
  const room = useRoomContext();
  const [confirming, setConfirming] = useState(false);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const receiveRecordingNotice = (payload: Uint8Array) => {
      try {
        const message: unknown = JSON.parse(new TextDecoder().decode(payload));
        if (typeof message === 'object' && message !== null && 'type' in message &&
          message.type === 'classroom-recording' && 'status' in message) {
          const nextStatus = message.status;
          if (nextStatus === 'RECORDING' || nextStatus === 'PROCESSING') {
            onState({ status: nextStatus, playbackUrl: null, classStatus: 'Live' });
          }
        }
      } catch (parseError) {
        console.error('Ignoring an invalid classroom recording notice.', parseError);
      }
    };
    room.on(RoomEvent.DataReceived, receiveRecordingNotice);
    return () => {
      room.off(RoomEvent.DataReceived, receiveRecordingNotice);
    };
  }, [onState, room]);

  const broadcastStatus = async (nextStatus: 'RECORDING' | 'PROCESSING') => {
    const data = new TextEncoder().encode(JSON.stringify({ type: 'classroom-recording', status: nextStatus }));
    await room.localParticipant.publishData(data, { reliable: true, topic: 'classroom-recording' });
  };

  const start = async () => {
    setBusy(true);
    onError('');
    try {
      const result = await requestClassroomApi<ClassroomRecordingStatus>(
        `/${encodeURIComponent(classId)}/recording/start`,
        { method: 'POST' }
      );
      onState(result);
      await broadcastStatus('RECORDING');
      setConfirming(false);
      setConsentConfirmed(false);
    } catch (requestError) {
      onError(requestError instanceof Error ? requestError.message : 'Recording could not be started.');
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    setBusy(true);
    onError('');
    try {
      const result = await requestClassroomApi<ClassroomRecordingStatus>(
        `/${encodeURIComponent(classId)}/recording/stop`,
        { method: 'POST' }
      );
      onState(result);
      await broadcastStatus('PROCESSING');
    } catch (requestError) {
      onError(requestError instanceof Error ? requestError.message : 'Recording could not be stopped.');
    } finally {
      setBusy(false);
    }
  };

  if (!isInstructor) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-slate-950/60 px-4 py-3">
      <div className="flex items-center gap-2 text-xs text-slate-300">
        <Video className="h-4 w-4 text-indigo-300" />
        {status === 'RECORDING' ? 'Recording to private cloud storage' : status === 'PROCESSING' ? 'Finalizing the recording' : status === 'READY' ? 'Cloud recording saved' : 'Recording is off'}
      </div>
      {status === 'RECORDING' ? (
        <button type="button" disabled={busy} onClick={stop} className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50">
          <Radio className="h-3.5 w-3.5" /> {busy ? 'Stopping…' : 'Stop recording'}
        </button>
      ) : status === 'READY' ? (
        <span className="text-xs font-bold text-emerald-300">Recording saved</span>
      ) : status === 'STARTING' || status === 'PROCESSING' ? (
        <span className="text-xs font-semibold text-amber-200">Please wait…</span>
      ) : confirming ? (
        <div className="flex w-full flex-col gap-2 rounded-xl border border-white/10 bg-slate-900 p-3 sm:w-auto">
          <p className="max-w-xl text-xs leading-relaxed text-slate-300">
            Recording captures the classroom audio and video and saves it to private cloud storage. Notify participants and obtain their consent before you start.
          </p>
          <label className="flex items-start gap-2 text-xs text-slate-200">
            <input type="checkbox" checked={consentConfirmed} onChange={event => setConsentConfirmed(event.target.checked)} className="mt-0.5 accent-indigo-500" />
            I have notified the participants and received consent to record.
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-white/5">Cancel</button>
            <button type="button" disabled={!consentConfirmed || busy} onClick={start} className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? 'Starting…' : 'Start recording'}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className="inline-flex items-center gap-2 rounded-lg border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-100 hover:bg-rose-500/20">
          <Radio className="h-3.5 w-3.5" /> Start recording
        </button>
      )}
    </div>
  );
}

function ClassroomMessage({
  title,
  message,
  onBack,
  loading = false,
  error
}: {
  title: string;
  message: string;
  onBack?: () => void;
  loading?: boolean;
  error?: string | null;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
      <section className="w-full max-w-lg rounded-3xl border border-white/10 bg-slate-900 p-8 text-center shadow-2xl">
        {loading ? <LoaderCircle className="mx-auto h-8 w-8 animate-spin text-indigo-300" /> : <Video className="mx-auto h-8 w-8 text-indigo-300" />}
        <h1 className="mt-4 text-xl font-black">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">{message}</p>
        {error && <p role="alert" className="mt-3 text-xs text-rose-300">{error}</p>}
        {onBack && (
          <button type="button" onClick={onBack} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold hover:bg-indigo-700">
            <ArrowLeft className="h-4 w-4" /> Back to LearnSphere
          </button>
        )}
      </section>
    </main>
  );
}
