import React, { useEffect, useState } from 'react';
import { Modal } from './UI';
import type { BookingType, TeacherProfile, TeachingMode } from '../types';
import { useApp } from '../context/AppContext';
import { formatRupees } from '../utils/validation';

export const DemoBookingModal: React.FC<{
  teacher: TeacherProfile | null;
  type: BookingType;
  onClose: () => void;
}> = ({ teacher, type, onClose }) => {
  const { createBooking, profile, demoStudentProfile } = useApp();
  const [date, setDate] = useState('2026-12-20');
  const [slot, setSlot] = useState('5:00 PM – 5:30 PM');
  const [subject, setSubject] = useState('');
  const [className, setClassName] = useState('Class 10');
  const [board, setBoard] = useState('CBSE');
  const [mode, setMode] = useState<TeachingMode>('Live Online');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (teacher) {
      setSubject(teacher.subjects[0] || 'Mathematics');
      setClassName(`Class ${teacher.classes[0] || '10'}`);
      setBoard(teacher.boards[0] || 'CBSE');
      setMode(teacher.modes[0] || 'Live Online');
      setSlot(type === 'demo' ? '5:00 PM – 5:30 PM' : '5:00 PM – 6:30 PM');
      setNotes('');
    }
  }, [teacher, type]);

  if (!teacher) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createBooking({
        type,
        teacher,
        subject,
        className,
        board,
        mode,
        preferredDate: date,
        timeSlot: slot,
        notes,
        studentName: profile?.displayName || demoStudentProfile.displayName,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(teacher)}
      onClose={onClose}
      title={type === 'demo' ? 'Request Demo Class' : 'Book Tuition'}
      subtitle={
        type === 'demo'
          ? `Schedule a 30-minute demo class with ${teacher.name}.`
          : `Request monthly tuition with ${teacher.name} (${formatRupees(teacher.monthlyFee)}/month).`
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Subject</span>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
            >
              {teacher.subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Teaching Mode</span>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as TeachingMode)}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
            >
              {teacher.modes.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Class</span>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
            >
              {teacher.classes.map((c) => (
                <option key={c} value={`Class ${c}`}>
                  Class {c}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Education Board</span>
            <select
              value={board}
              onChange={(e) => setBoard(e.target.value)}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
            >
              {teacher.boards.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">
              {type === 'demo' ? 'Preferred Date' : 'Preferred Start Date'}
            </span>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Preferred Time Slot</span>
            <select
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
            >
              {type === 'demo' ? (
                <>
                  <option>5:00 PM – 5:30 PM</option>
                  <option>6:00 PM – 6:30 PM</option>
                  <option>7:00 PM – 7:30 PM</option>
                  <option>10:00 AM – 10:30 AM</option>
                </>
              ) : (
                <>
                  <option>4:30 PM – 6:00 PM</option>
                  <option>5:00 PM – 6:30 PM</option>
                  <option>6:30 PM – 8:00 PM</option>
                  <option>6:00 AM – 7:30 AM</option>
                </>
              )}
            </select>
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-navy">Learning Goals / Notes (Optional)</span>
          <textarea
            rows={3}
            maxLength={600}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Share topics you want to focus on or upcoming exam dates..."
            className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
          />
        </label>

        <div className="flex items-center justify-end gap-sm pt-sm">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant font-label text-label-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-label-lg"
          >
            {submitting
              ? 'Sending...'
              : type === 'demo'
                ? 'Confirm Demo Request'
                : 'Submit Booking Request'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
