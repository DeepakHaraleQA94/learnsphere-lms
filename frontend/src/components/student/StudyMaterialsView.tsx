'use client';

import React, { useState } from 'react';
import { useLMS } from '@/lib/store';
import {
  BookOpen,
  ExternalLink,
  FileArchive,
  FileCode,
  FileText,
  Folder,
  Layers,
  Link2,
  PlayCircle,
  Search
} from 'lucide-react';

export default function StudyMaterialsView() {
  const { materials, courses, batches, currentUser, activeContextId, enrolledCourseIds } = useLMS();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedModule, setSelectedModule] = useState('All');

  const studentBatchNames = new Set([
    ...(currentUser.instituteId === activeContextId && currentUser.batch ? [currentUser.batch] : []),
    ...(currentUser.memberships || [])
      .filter(membership =>
        membership.instituteId === activeContextId &&
        membership.roleInInstitute === 'STUDENT' &&
        membership.status === 'Active' &&
        !!membership.batch
      )
      .flatMap(membership => membership.batch ? [membership.batch] : [])
  ]);
  const batchCourseIds = courses
    .filter(course => batches.some(batch =>
      studentBatchNames.has(batch.name) &&
      batch.instituteId === course.instituteId &&
      (batch.assignedCourse === course.id || batch.assignedCourse === course.name)
    ))
    .map(course => course.id);
  const enrolledIdSet = new Set([...enrolledCourseIds, ...batchCourseIds]);
  const legacyEnrolledCourseName = currentUser.courseEnrolled?.trim().toLowerCase();
  const enrolledCourses = courses.filter(course =>
    enrolledIdSet.has(course.id) ||
    (!!legacyEnrolledCourseName && course.name.trim().toLowerCase() === legacyEnrolledCourseName)
  );
  const selectedCourse = enrolledCourses.find(course => course.id === selectedCourseId) || enrolledCourses[0];
  const courseMaterials = materials.filter(material =>
    enrolledCourses.some(course => course.id === material.courseId) &&
    (!material.batch || studentBatchNames.has(material.batch))
  );
  const selectedCourseMaterials = courseMaterials.filter(material => material.courseId === selectedCourse?.id);
  const modules = ['All', ...Array.from(new Set(selectedCourseMaterials.map(material => material.moduleName)))];
  const filteredMaterials = selectedCourseMaterials.filter(material => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch = !query ||
      material.title.toLowerCase().includes(query) ||
      material.topicName.toLowerCase().includes(query) ||
      material.moduleName.toLowerCase().includes(query);
    const matchesModule = selectedModule === 'All' || material.moduleName === selectedModule;
    return matchesSearch && matchesModule;
  });

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'PDF':
        return <FileText className="h-5 w-5 text-rose-600" />;
      case 'PPT':
        return <Layers className="h-5 w-5 text-amber-600" />;
      case 'DOCX':
        return <FileText className="h-5 w-5 text-blue-600" />;
      case 'ZIP':
        return <FileArchive className="h-5 w-5 text-purple-600" />;
      case 'LINK':
        return <Link2 className="h-5 w-5 text-indigo-600" />;
      case 'VIDEO':
        return <PlayCircle className="h-5 w-5 text-rose-600" />;
      default:
        return <FileCode className="h-5 w-5 text-emerald-600" />;
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">Study Materials</h1>
          <p className="text-xs text-slate-500">Resources shared for your enrolled courses and batches.</p>
        </div>
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-xs">
          <BookOpen className="h-4 w-4 text-indigo-600" />
          <span>Course</span>
          <select
            value={selectedCourse?.id || ''}
            onChange={event => { setSelectedCourseId(event.target.value); setSelectedModule('All'); }}
            className="max-w-56 bg-transparent font-bold text-slate-900 outline-none"
          >
            {enrolledCourses.length === 0 && <option value="">No enrolled course</option>}
            {enrolledCourses.map(course => <option key={course.id} value={course.id}>{course.name}</option>)}
          </select>
        </label>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search resources, modules, or topics..."
            value={searchQuery}
            onChange={event => setSearchQuery(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-xs text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {modules.map(module => (
            <button
              key={module}
              type="button"
              onClick={() => setSelectedModule(module)}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                selectedModule === module
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {module}
            </button>
          ))}
        </div>
      </div>

      {enrolledCourses.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No enrolled courses are linked to this account yet.
        </div>
      ) : filteredMaterials.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No matching resources have been published for {selectedCourse?.name} yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredMaterials.map(material => (
            <article key={material.id} className="group flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:shadow-md">
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                  <Folder className="h-3 w-3" />
                  <span>{material.moduleName}</span>
                  <span className="text-slate-400">/</span>
                  <span className="text-slate-500">{material.topicName}</span>
                </div>
                <div className="mt-1 flex items-start gap-3">
                  <div className="shrink-0 rounded-2xl border border-slate-200 bg-slate-50 p-2.5 transition-transform group-hover:scale-105">
                    {getFileIcon(material.fileType)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 transition-colors group-hover:text-indigo-600">
                      {material.title}
                    </h2>
                    <p className="mt-1 text-[10px] font-medium text-slate-500">{material.fileType} · Shared link</p>
                  </div>
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-[10px] font-medium text-slate-500">
                  {material.batch ? `For ${material.batch}` : 'Course resource'}
                </span>
                <a
                  href={material.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs font-bold text-indigo-600 transition-colors hover:text-indigo-700"
                >
                  <span>Open resource</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
