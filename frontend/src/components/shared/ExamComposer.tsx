'use client';

import React, { useMemo, useState } from 'react';
import type { Batch, Course, OnlineTest, TestQuestion } from '@/types';
import { getLocalDateAfterDays, getLocalDateString } from '@/lib/dateUtils';
import { AlertCircle, CalendarDays, CheckSquare, Clock3, FileQuestion, Shuffle } from 'lucide-react';

interface ExamComposerProps {
  courses: Course[];
  batches: Batch[];
  questions: TestQuestion[];
  category: NonNullable<OnlineTest['category']>;
  onCreate: (test: Partial<OnlineTest>) => Promise<OnlineTest>;
  onCreated: (test: OnlineTest) => void;
}

export default function ExamComposer({
  courses,
  batches,
  questions,
  category,
  onCreate,
  onCreated
}: ExamComposerProps) {
  const [testName, setTestName] = useState('');
  const [courseId, setCourseId] = useState('');
  const [batchName, setBatchName] = useState('');
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [passingPercent, setPassingPercent] = useState(60);
  const [startDate, setStartDate] = useState(() => getLocalDateString());
  const [endDate, setEndDate] = useState(() => getLocalDateAfterDays(7));
  const [negativeMarking, setNegativeMarking] = useState(false);
  const [randomQuestions, setRandomQuestions] = useState(true);
  const [randomizeOptions, setRandomizeOptions] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activeCourses = courses.filter(course => course.status === 'Active');
  const selectedCourse = activeCourses.find(course => course.id === courseId);
  const availableBatches = batches.filter(batch =>
    batch.status === 'Active' &&
    selectedCourse &&
    (batch.assignedCourse === selectedCourse.id || batch.assignedCourse === selectedCourse.name)
  );
  const availableQuestions = questions.filter(question =>
    (question.type === 'Multiple Choice' || question.type === 'True/False') &&
    (!question.courseId || question.courseId === courseId)
  );
  const selectedQuestions = useMemo(
    () => availableQuestions.filter(question => selectedQuestionIds.includes(question.id)),
    [availableQuestions, selectedQuestionIds]
  );
  const maximumMarks = selectedQuestions.reduce((total, question) => total + question.marks, 0);

  const toggleQuestion = (questionId: string) => {
    setSelectedQuestionIds(current =>
      current.includes(questionId) ? current.filter(id => id !== questionId) : [...current, questionId]
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const created = await onCreate({
        testName: testName.trim(),
        category,
        courseId,
        courseName: selectedCourse?.name,
        batch: batchName,
        durationMinutes,
        passingMarks: Math.ceil(maximumMarks * passingPercent / 100),
        startDate,
        endDate,
        negativeMarking,
        negativeMarkRatio: 0.25,
        randomQuestions,
        randomizeOptions,
        publishedResults: false,
        questions: selectedQuestions
      });
      onCreated(created);
      setTestName('');
      setBatchName('');
      setSelectedQuestionIds([]);
      setDurationMinutes(30);
      setPassingPercent(60);
      setStartDate(getLocalDateString());
      setEndDate(getLocalDateAfterDays(7));
      setNegativeMarking(false);
      setRandomQuestions(true);
      setRandomizeOptions(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Examination could not be scheduled.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="rounded-2xl bg-blue-100 p-3 text-blue-700"><CheckSquare className="h-5 w-5" /></div>
        <div>
          <h2 className="text-base font-black text-slate-900">Schedule {category === 'Mock Test' ? 'a mock test' : 'an examination'}</h2>
          <p className="mt-1 text-xs text-slate-500">Choose a course and enrolled batch, then select the exact questions students will receive.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="space-y-1">
          <span className="text-xs font-bold text-slate-700">Title</span>
          <input required maxLength={120} value={testName} onChange={event => setTestName(event.target.value)} placeholder="e.g. Java Collections Assessment" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs" />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-bold text-slate-700">Course</span>
          <select required value={courseId} onChange={event => { setCourseId(event.target.value); setBatchName(''); setSelectedQuestionIds([]); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs">
            <option value="">Select an active course</option>
            {activeCourses.map(course => <option key={course.id} value={course.id}>{course.name}</option>)}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-xs font-bold text-slate-700">Assigned batch</span>
          <select required value={batchName} onChange={event => setBatchName(event.target.value)} disabled={!courseId} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs disabled:opacity-60">
            <option value="">Select a batch with active students</option>
            {availableBatches.map(batch => <option key={batch.id} value={batch.name}>{batch.name} · {batch.studentCount} students</option>)}
          </select>
          {courseId && availableBatches.length === 0 && <span className="block text-[11px] text-amber-700">No active batch is assigned to this course.</span>}
        </label>
        <label className="space-y-1">
          <span className="text-xs font-bold text-slate-700">Duration (minutes)</span>
          <input required type="number" min={5} max={300} step={1} value={durationMinutes} onChange={event => setDurationMinutes(Number(event.target.value))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs" />
        </label>
        <label className="space-y-1">
          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700"><CalendarDays className="h-3.5 w-3.5" /> Opens</span>
          <input required type="date" value={startDate} onChange={event => { setStartDate(event.target.value); if (endDate < event.target.value) setEndDate(event.target.value); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs" />
        </label>
        <label className="space-y-1">
          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700"><CalendarDays className="h-3.5 w-3.5" /> Closes</span>
          <input required type="date" min={startDate} value={endDate} onChange={event => setEndDate(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs" />
        </label>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-black text-slate-900"><FileQuestion className="h-4 w-4 text-blue-600" /> Select questions</h3>
            <p className="mt-1 text-[11px] text-slate-500">Only auto-graded multiple choice and true/false questions are selectable.</p>
          </div>
          <div className="rounded-xl bg-white px-3 py-2 text-right shadow-xs">
            <div className="text-[10px] font-bold uppercase text-slate-500">Selected</div>
            <div className="text-sm font-black text-blue-700">{selectedQuestions.length} questions · {maximumMarks} marks</div>
          </div>
        </div>
        {!courseId ? (
          <p className="rounded-xl bg-white p-4 text-xs text-slate-500">Select a course to see available questions.</p>
        ) : availableQuestions.length === 0 ? (
          <p className="rounded-xl bg-amber-50 p-4 text-xs text-amber-800">There are no questions for this course yet. Add them in the Question Bank tab first.</p>
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {availableQuestions.map(question => {
              const checked = selectedQuestionIds.includes(question.id);
              return (
                <label key={question.id} className={`flex cursor-pointer gap-3 rounded-xl border p-3 transition-colors ${checked ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-white hover:border-blue-200'}`}>
                  <input type="checkbox" checked={checked} onChange={() => toggleQuestion(question.id)} className="mt-0.5 accent-blue-600" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase text-blue-700">{question.topic || 'General'}</span>
                      <span className="text-[10px] text-slate-500">{question.type} · {question.marks} marks</span>
                    </span>
                    <span className="mt-1 block text-xs font-semibold text-slate-800">{question.questionText}</span>
                    <span className="mt-1 block truncate text-[10px] text-slate-500">{question.options.join(' · ')}</span>
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="space-y-1">
          <span className="text-xs font-bold text-slate-700">Passing score</span>
          <div className="flex items-center gap-2">
            <input type="number" min={0} max={100} step={1} value={passingPercent} onChange={event => setPassingPercent(Number(event.target.value))} className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs" />
            <span className="text-xs text-slate-600">% · {Math.ceil(maximumMarks * passingPercent / 100)} of {maximumMarks} marks</span>
          </div>
        </label>
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input type="checkbox" checked={negativeMarking} onChange={event => setNegativeMarking(event.target.checked)} className="accent-rose-600" />
            Deduct 25% of a question&apos;s marks for a wrong answer
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input type="checkbox" checked={randomQuestions} onChange={event => setRandomQuestions(event.target.checked)} className="accent-blue-600" />
            <Shuffle className="h-3.5 w-3.5" /> Shuffle question order for each student
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input type="checkbox" checked={randomizeOptions} onChange={event => setRandomizeOptions(event.target.checked)} className="accent-blue-600" />
            Shuffle answer options for each student
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
          <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Students in the selected batch can attempt this during the scheduled date window. Results stay private until staff publish them.
        </p>
        <button
          type="submit"
          disabled={isSubmitting || !testName.trim() || !courseId || !batchName || selectedQuestions.length === 0 || passingPercent < 0 || passingPercent > 100}
          className="shrink-0 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >{isSubmitting ? 'Scheduling…' : `Schedule ${category === 'Mock Test' ? 'Mock Test' : 'Examination'}`}</button>
      </div>
      {errorMessage && <p role="alert" className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{errorMessage}</p>}
    </form>
  );
}
