'use client';

import React, { useState } from 'react';
import type { Course, TestQuestion } from '@/types';
import { useLMS } from '@/lib/store';
import { BookOpen, Database, Plus, Trash2 } from 'lucide-react';

interface QuestionBankManagerProps {
  courses: Course[];
  questions: TestQuestion[];
  onAdd: (question: Omit<TestQuestion, 'id'>) => Promise<unknown> | void;
  onDelete: (questionId: string) => Promise<unknown> | void;
}

export default function QuestionBankManager({
  courses,
  questions,
  onAdd,
  onDelete
}: QuestionBankManagerProps) {
  const { currentUser, activeContextId } = useLMS();
  const [topic, setTopic] = useState('');
  const [courseId, setCourseId] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [questionType, setQuestionType] = useState<'Multiple Choice' | 'True/False'>('Multiple Choice');
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctOptionIndex, setCorrectOptionIndex] = useState(0);
  const [marks, setMarks] = useState(10);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingQuestionId, setDeletingQuestionId] = useState<string | null>(null);

  const visibleCourses = courses.filter(course => course.status === 'Active');
  const visibleQuestions = questions.filter(question =>
    !question.courseId || visibleCourses.some(course => course.id === question.courseId)
  );
  const activeOptions = questionType === 'True/False' ? ['True', 'False'] : options;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    setErrorMessage(null);
    setIsSaving(true);
    try {
      await onAdd({
        topic: topic.trim() || 'General',
        courseId: courseId || undefined,
        difficulty: 'Intermediate',
        questionText: questionText.trim(),
        type: questionType,
        options: questionType === 'True/False' ? ['True', 'False'] : options,
        correctOptionIndex,
        explanation: `Added by ${currentUser.firstName} ${currentUser.lastName}`,
        marks
      });
      setQuestionText('');
      setOptions(['', '', '', '']);
      setCorrectOptionIndex(0);
      setMarks(10);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Question could not be saved.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (questionId: string) => {
    if (deletingQuestionId) return;
    setErrorMessage(null);
    setDeletingQuestionId(questionId);
    try {
      await onDelete(questionId);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Question could not be deleted.');
    } finally {
      setDeletingQuestionId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-violet-50 via-white to-blue-50 p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-2xl bg-violet-100 p-3 text-violet-700"><Database className="h-5 w-5" /></div>
          <div>
            <h2 className="text-base font-black text-slate-900">Question Bank</h2>
            <p className="mt-1 text-xs text-slate-500">Build course-ready questions and reuse them in scheduled exams.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 text-xs">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Course scope</span>
              <select value={courseId} onChange={event => setCourseId(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <option value="">Share across my institute courses</option>
                {visibleCourses.map(course => <option key={course.id} value={course.id}>{course.name}</option>)}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Topic</span>
              <input maxLength={100} value={topic} onChange={event => setTopic(event.target.value)} placeholder="e.g. Collections" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Question type</span>
              <select
                value={questionType}
                onChange={event => {
                  const nextType = event.target.value === 'True/False' ? 'True/False' : 'Multiple Choice';
                  setQuestionType(nextType);
                  setCorrectOptionIndex(0);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              >
                <option>Multiple Choice</option>
                <option>True/False</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1">
            <span className="font-bold text-slate-700">Question</span>
            <textarea required maxLength={2000} rows={2} value={questionText} onChange={event => setQuestionText(event.target.value)} placeholder="Write a clear question..." className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {activeOptions.map((option, index) => (
              <label key={index} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <input type="radio" name="correct-question-option" checked={correctOptionIndex === index} onChange={() => setCorrectOptionIndex(index)} />
                <span className="w-5 shrink-0 font-black text-violet-700">{String.fromCharCode(65 + index)}</span>
                {questionType === 'True/False' ? (
                  <span className="font-semibold text-slate-700">{option}</span>
                ) : (
                  <input
                    required
                    maxLength={300}
                    value={option}
                    onChange={event => setOptions(previous => previous.map((item, itemIndex) => itemIndex === index ? event.target.value : item))}
                    placeholder={`Option ${String.fromCharCode(65 + index)}`}
                    className="min-w-0 flex-1 bg-transparent outline-none"
                  />
                )}
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Marks</span>
              <input required type="number" min={1} max={1000} step={1} value={marks} onChange={event => setMarks(Number(event.target.value))} className="block w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            </label>
            <button type="submit" disabled={isSaving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 font-bold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50">
              <Plus className="h-4 w-4" /> {isSaving ? 'Saving...' : 'Add to Question Bank'}
            </button>
          </div>
        </form>

        {errorMessage && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-800">{errorMessage}</p>}
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-black text-slate-900">Available Questions</h3>
          <p className="mt-1 text-xs text-slate-500">System and institute questions: {visibleQuestions.length}</p>
        </div>
      </div>
      {visibleQuestions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          No questions in this scope yet. Add the first question above.
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleQuestions.map(question => {
            const canDelete = question.instituteId === activeContextId &&
              (currentUser.role === 'INSTITUTE_ADMIN' || question.createdById === currentUser.id);
            const course = visibleCourses.find(item => item.id === question.courseId);
            return (
              <article key={question.id} className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">{question.topic || 'General'}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">{question.type}</span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">{question.marks} marks</span>
                    {course && <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500"><BookOpen className="h-3 w-3" />{course.name}</span>}
                    {question.instituteId === 'SYSTEM' && <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-700">System</span>}
                  </div>
                  <p className="mt-2 text-sm font-bold text-slate-900">{question.questionText}</p>
                  <div className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                    {question.options.map((option, index) => (
                      <p key={`${question.id}-${index}`} className={`text-xs ${index === question.correctOptionIndex ? 'font-bold text-emerald-700' : 'text-slate-600'}`}>
                        {String.fromCharCode(65 + index)}. {option}{index === question.correctOptionIndex ? ' · Correct' : ''}
                      </p>
                    ))}
                  </div>
                  {question.explanation && <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{question.explanation}</p>}
                </div>
                {canDelete && (
                  <button type="button" onClick={() => void handleDelete(question.id)} disabled={deletingQuestionId === question.id} aria-label="Delete question" className="shrink-0 rounded-lg p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-50">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
