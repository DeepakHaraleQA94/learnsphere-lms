'use client';

import React, { useState } from 'react';
import type { Batch, Course, StudyMaterial } from '@/types';
import { BookOpen, ExternalLink, FileText, FolderTree, Link2, PlayCircle } from 'lucide-react';

interface StudyMaterialManagerProps {
  courses: Course[];
  batches: Batch[];
  materials: StudyMaterial[];
  onPublish: (material: Partial<StudyMaterial>) => Promise<StudyMaterial>;
}

export default function StudyMaterialManager({
  courses,
  batches,
  materials,
  onPublish
}: StudyMaterialManagerProps) {
  const [courseId, setCourseId] = useState('');
  const [batchName, setBatchName] = useState('');
  const [moduleName, setModuleName] = useState('');
  const [topicName, setTopicName] = useState('');
  const [title, setTitle] = useState('');
  const [fileType, setFileType] = useState<StudyMaterial['fileType']>('PDF');
  const [fileUrl, setFileUrl] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const activeCourses = courses.filter(course => course.status === 'Active');
  const selectedCourse = activeCourses.find(course => course.id === courseId);
  const availableBatches = batches.filter(batch =>
    batch.status === 'Active' &&
    (!selectedCourse ||
      batch.assignedCourse === selectedCourse.id ||
      batch.assignedCourse === selectedCourse.name)
  );
  const visibleMaterials = materials
    .filter(material => activeCourses.some(course => course.id === material.courseId))
    .sort((left, right) => (right.createdAt || '').localeCompare(left.createdAt || ''));

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setIsSaving(true);
    try {
      await onPublish({
        courseId,
        batch: batchName || undefined,
        moduleName,
        topicName,
        title,
        fileType,
        fileUrl
      });
      setTitle('');
      setFileUrl('');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'The study material could not be published.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-5 shadow-sm">
        <div className="mb-4 flex items-start gap-3">
          <div className="rounded-2xl bg-indigo-100 p-3 text-indigo-700"><FolderTree className="h-5 w-5" /></div>
          <div>
            <h2 className="text-base font-black text-slate-900">Publish study material</h2>
            <p className="mt-1 text-xs text-slate-600">Organize a shareable resource by course, module, and topic.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs md:grid-cols-2 xl:grid-cols-4">
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Course</span>
            <select required value={courseId} onChange={event => { setCourseId(event.target.value); setBatchName(''); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option value="">Select course</option>
              {activeCourses.map(course => <option key={course.id} value={course.id}>{course.name}</option>)}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Audience</span>
            <select value={batchName} onChange={event => setBatchName(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option value="">All learners in course</option>
              {availableBatches.map(batch => <option key={batch.id} value={batch.name}>{batch.name}</option>)}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Module</span>
            <input required maxLength={100} value={moduleName} onChange={event => setModuleName(event.target.value)} placeholder="e.g. Collections" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Topic</span>
            <input required maxLength={100} value={topicName} onChange={event => setTopicName(event.target.value)} placeholder="e.g. HashMap internals" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1 md:col-span-2">
            <span className="font-bold text-slate-700">Resource title</span>
            <input required maxLength={120} value={title} onChange={event => setTitle(event.target.value)} placeholder="Add a clear title students can search" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Resource type</span>
            <select value={fileType} onChange={event => setFileType(event.target.value as StudyMaterial['fileType'])} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option value="PDF">PDF</option>
              <option value="DOCX">Word document</option>
              <option value="PPT">Slides</option>
              <option value="VIDEO">Video</option>
              <option value="ZIP">ZIP archive</option>
              <option value="LINK">Web link</option>
            </select>
          </label>
          <label className="space-y-1 md:col-span-2 xl:col-span-3">
            <span className="font-bold text-slate-700">Shareable HTTPS link</span>
            <input required type="url" pattern="https://.*" maxLength={2048} value={fileUrl} onChange={event => setFileUrl(event.target.value)} placeholder="https://drive.google.com/... or your learning resource URL" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <button type="submit" disabled={isSaving || activeCourses.length === 0} className="inline-flex items-center justify-center gap-2 self-end rounded-xl bg-indigo-600 px-4 py-2.5 font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
          <Link2 className="h-4 w-4" /> {isSaving ? 'Publishing...' : 'Publish resource'}
          </button>
          <p className="text-[11px] leading-relaxed text-slate-500 md:col-span-2 xl:col-span-4">
            Use a link students can open, and set its sharing permissions for the selected audience. LearnSphere stores the link, not the file itself.
          </p>
        </form>

        {activeCourses.length === 0 && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">An active course is required before resources can be published.</p>}
        {errorMessage && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-800">{errorMessage}</p>}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-900">Published resources</h3>
            <p className="mt-1 text-xs text-slate-500">{visibleMaterials.length} resource{visibleMaterials.length === 1 ? '' : 's'} available in your courses.</p>
          </div>
          <BookOpen className="h-5 w-5 text-indigo-500" />
        </div>
        {visibleMaterials.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
            No study resources have been published for these courses yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {visibleMaterials.map(material => {
              const course = activeCourses.find(item => item.id === material.courseId);
              const Icon = material.fileType === 'VIDEO' ? PlayCircle : material.fileType === 'LINK' ? Link2 : FileText;
              return (
                <article key={material.id} className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="rounded-xl bg-indigo-50 p-2 text-indigo-700"><Icon className="h-4 w-4" /></span>
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-bold text-slate-900">{material.title}</h4>
                      <p className="mt-1 text-xs text-slate-500">{course?.name} · {material.moduleName} · {material.topicName}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{material.batch ? `For ${material.batch}` : 'All course learners'} · {material.fileType}</p>
                    </div>
                  </div>
                  <a href={material.fileUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${material.title}`} className="shrink-0 rounded-lg p-2 text-indigo-600 hover:bg-indigo-50">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
