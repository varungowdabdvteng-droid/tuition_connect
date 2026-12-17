import React from 'react';
import type { Assignment, ProgressUpdate, TestAttempt } from '../types';
import { Icon, ProgressBar, StatusBadge, toneForStatus } from './UI';
import { formatTodayLabel } from '../utils/validation';

export const PrintableReport: React.FC<{
  studentName: string;
  className: string;
  board: string;
  attendancePct: number;
  lessonsCompleted: number;
  totalLessons: number;
  avgMarks: number;
  progressUpdates: ProgressUpdate[];
  testAttempts: TestAttempt[];
  assignments: Assignment[];
}> = ({
  studentName,
  className,
  board,
  attendancePct,
  lessonsCompleted,
  totalLessons,
  avgMarks,
  progressUpdates,
  testAttempts,
  assignments,
}) => {
  return (
    <div className="bg-surface border border-outline rounded-md p-lg lg:p-xl flex flex-col gap-lg print-container">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-md pb-md border-b border-outline">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[8px] bg-primary text-on-primary flex items-center justify-center">
            <Icon name="school" className="text-[22px]" />
          </div>
          <div>
            <h2 className="font-headline text-headline-sm text-navy">TuitionConnect Academic Report</h2>
            <p className="font-body text-body-md text-secondary-text">
              Generated {formatTodayLabel()} • Demonstration Academic Record
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg self-start"
        >
          <Icon name="print" className="text-[18px]" />
          <span>Print / Save as PDF</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-md p-md rounded-[8px] bg-background border border-outline">
        <div>
          <p className="font-label text-label-md text-secondary-text">Student Name</p>
          <p className="font-title text-title-md text-navy">{studentName}</p>
        </div>
        <div>
          <p className="font-label text-label-md text-secondary-text">Class &amp; Board</p>
          <p className="font-title text-title-md text-navy">
            {className} • {board}
          </p>
        </div>
        <div>
          <p className="font-label text-label-md text-secondary-text">Reporting Term</p>
          <p className="font-title text-title-md text-navy">Academic Year 2026–27 (Term 2)</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
        <div className="border border-outline rounded-md p-md">
          <p className="font-label text-label-md text-secondary-text">Attendance</p>
          <p className="font-headline text-headline-md text-success tabular-nums mt-1">{attendancePct}%</p>
        </div>
        <div className="border border-outline rounded-md p-md">
          <p className="font-label text-label-md text-secondary-text">Lessons Completed</p>
          <p className="font-headline text-headline-md text-navy tabular-nums mt-1">
            {lessonsCompleted} / {totalLessons}
          </p>
        </div>
        <div className="border border-outline rounded-md p-md">
          <p className="font-label text-label-md text-secondary-text">Average Test Score</p>
          <p className="font-headline text-headline-md text-primary tabular-nums mt-1">{avgMarks}%</p>
        </div>
        <div className="border border-outline rounded-md p-md">
          <p className="font-label text-label-md text-secondary-text">Assignments Evaluated</p>
          <p className="font-headline text-headline-md text-navy tabular-nums mt-1">
            {assignments.filter((a) => a.status === 'Evaluated').length} / {assignments.length}
          </p>
        </div>
      </div>

      <section className="flex flex-col gap-md">
        <h3 className="font-title text-title-md text-navy">Subject Progress Summary</h3>
        <div className="grid grid-cols-1 gap-md">
          {[
            { label: 'Mathematics — Anil Kumar', pct: 82, tone: 'primary' as const },
            { label: 'Science — Priya Sharma', pct: 74, tone: 'primary' as const },
            { label: 'English — Kavitha Deshpande', pct: 90, tone: 'success' as const },
          ].map((s) => (
            <div key={s.label}>
              <div className="flex justify-between text-body-md mb-1">
                <span className="font-medium text-navy">{s.label}</span>
                <span className="font-label text-label-md text-navy tabular-nums">{s.pct}%</span>
              </div>
              <ProgressBar value={s.pct} tone={s.tone} height="md" />
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-sm">
        <h3 className="font-title text-title-md text-navy">Recent Test Results</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                <th className="px-3 py-2 font-label text-label-md">Assessment</th>
                <th className="px-3 py-2 font-label text-label-md">Subject</th>
                <th className="px-3 py-2 font-label text-label-md">Date</th>
                <th className="px-3 py-2 font-label text-label-md text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {testAttempts.map((att) => (
                <tr key={att.id}>
                  <td className="px-3 py-2.5 font-medium text-navy">{att.testTitle}</td>
                  <td className="px-3 py-2.5 text-on-surface-variant">{att.subject}</td>
                  <td className="px-3 py-2.5 text-secondary-text tabular-nums">{att.completedAt}</td>
                  <td className="px-3 py-2.5 text-right font-label text-label-lg text-navy tabular-nums">
                    {att.score} / {att.totalMarks} ({Math.round((att.score / att.totalMarks) * 100)}%)
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-sm">
        <h3 className="font-title text-title-md text-navy">Teacher Feedback &amp; Remarks</h3>
        <div className="divide-y divide-outline border border-outline rounded-md">
          {progressUpdates.map((pu) => (
            <div key={pu.id} className="p-md flex flex-col gap-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-title text-title-md text-navy">
                  {pu.subject} — {pu.topicCovered}
                </p>
                <StatusBadge label={`Homework: ${pu.homeworkStatus}`} {...toneForStatus(pu.homeworkStatus)} />
              </div>
              <p className="font-body text-body-md text-on-surface-variant">{pu.feedback}</p>
              {pu.suggestions && (
                <p className="font-label text-label-md text-primary mt-0.5">
                  Next focus: {pu.suggestions}
                </p>
              )}
              <p className="font-label text-label-md text-secondary-text">
                {pu.teacherName} • {pu.dateLabel}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
