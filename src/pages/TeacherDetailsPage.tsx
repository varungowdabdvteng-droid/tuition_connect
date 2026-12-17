import React, { useState } from 'react';
import { Avatar, BrandLogo, EmptyState, Icon, StatusBadge, toneForStatus } from '../components/UI';
import { DemoBookingModal } from '../components/DemoBookingModal';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import type { BookingType } from '../types';
import { formatRupees } from '../utils/validation';

export const TeacherDetailsPage: React.FC<{ teacherId: string }> = ({ teacherId }) => {
  const { teachers, reviews, bookings, favorites, compareIds, toggleFavorite, toggleCompare, submitReview } = useApp();
  const { navigate } = useRouter();
  const [bookingModalType, setBookingModalType] = useState<BookingType | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const teacher = teachers.find((t) => t.id === teacherId);

  if (!teacher) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="bg-surface border-b border-outline">
          <div className="max-w-7xl mx-auto px-md lg:px-xl h-16 flex items-center justify-between">
            <BrandLogo onClick={() => navigate('/')} />
          </div>
        </header>
        <main className="flex-1 max-w-3xl w-full mx-auto px-md py-2xl">
          <EmptyState
            icon="person_off"
            title="Teacher profile not found"
            description="This educator listing may have been removed or is no longer available."
            actionLabel="Browse Marketplace"
            onAction={() => navigate('/find-tuition')}
          />
        </main>
      </div>
    );
  }

  const isVerified = teacher.verificationStatus === 'Verified';
  const isFav = favorites.includes(teacher.id);
  const isCompared = compareIds.includes(teacher.id);
  const teacherReviews = reviews.filter((r) => r.teacherId === teacher.id && r.status === 'Published');
  const completedBooking = bookings.find((b) => b.teacherId === teacher.id && b.status === 'Completed');

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completedBooking || comment.trim().length < 4) return;
    setSubmitting(true);
    try {
      await submitReview(completedBooking.id, teacher, rating, comment);
      setComment('');
      setRating(5);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="sticky top-0 z-40 bg-surface border-b border-outline">
        <div className="max-w-7xl mx-auto px-md lg:px-xl h-16 flex items-center justify-between gap-md">
          <BrandLogo onClick={() => navigate('/')} />
          <div className="flex items-center gap-sm">
            <button
              type="button"
              onClick={() => navigate('/find-tuition')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant font-label text-label-md"
            >
              <Icon name="arrow_back" className="text-[18px]" />
              <span>Back to Marketplace</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-md lg:px-xl py-xl flex flex-col gap-lg">
        <p className="font-label text-label-md text-secondary-text">
          <button type="button" onClick={() => navigate('/home')} className="hover:text-primary">Home</button> /{' '}
          <button type="button" onClick={() => navigate('/find-tuition')} className="hover:text-primary">Find Tuition</button> /{' '}
          <span className="text-navy">{teacher.name}</span>
        </p>

        {/* Profile Header */}
        <section className="bg-surface border border-outline rounded-md p-lg lg:p-xl shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-lg">
          <div className="flex flex-col sm:flex-row sm:items-center gap-md">
            <Avatar src={teacher.avatarUrl} name={teacher.name} size="xl" />
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-headline text-headline-md text-navy">{teacher.name}</h1>
                <StatusBadge
                  label={isVerified ? 'Verified Educator' : 'Verification Pending'}
                  {...toneForStatus(isVerified ? 'Verified' : 'Verification Pending')}
                />
              </div>
              <p className="font-body text-body-lg text-on-surface-variant">
                {teacher.qualification} • {teacher.experienceYears} years experience
              </p>
              <div className="flex flex-wrap items-center gap-md font-label text-label-md text-secondary-text mt-1">
                <span className="inline-flex items-center gap-1">
                  <Icon name="location_on" className="text-[16px] text-primary" />
                  {teacher.city}{teacher.centreName ? ` • ${teacher.centreName}` : ''} (Exact address shared only after booking)
                </span>
                <span className="tabular-nums text-navy">
                  ★ {teacher.reviewCount > 0 ? `${teacher.rating.toFixed(1)} (${teacher.reviewCount} reviews)` : 'No reviews yet'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-sm shrink-0">
            <button
              type="button"
              onClick={() => void toggleFavorite(teacher)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border font-label text-label-md ${
                isFav
                  ? 'border-error/30 bg-error-container text-error'
                  : 'border-outline-strong bg-surface text-navy hover:bg-surface-variant'
              }`}
            >
              <Icon name={isFav ? 'favorite' : 'favorite_border'} filled={isFav} className="text-[18px]" />
              <span>{isFav ? 'Saved' : 'Favorite'}</span>
            </button>
            <button
              type="button"
              onClick={() => toggleCompare(teacher.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border font-label text-label-md ${
                isCompared
                  ? 'border-primary bg-primary-container text-primary'
                  : 'border-outline-strong bg-surface text-navy hover:bg-surface-variant'
              }`}
            >
              <Icon name="compare_arrows" className="text-[18px]" />
              <span>{isCompared ? 'Added ✓' : 'Compare'}</span>
            </button>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          {/* Left Detailed Sections */}
          <div className="lg:col-span-8 flex flex-col gap-lg">
            <section className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-sm">
              <h2 className="font-title text-title-md text-navy">About Teacher</h2>
              <p className="font-body text-body-md text-on-surface-variant leading-relaxed">{teacher.bio}</p>
            </section>

            <section className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-sm">
              <h2 className="font-title text-title-md text-navy">Teaching Approach &amp; Description</h2>
              <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
                {teacher.teachingDescription}
              </p>
            </section>

            <section className="bg-surface border border-outline rounded-md p-lg grid grid-cols-1 sm:grid-cols-2 gap-lg">
              <div>
                <h3 className="font-title text-title-md text-navy mb-2">Qualifications</h3>
                <p className="font-body text-body-md text-on-surface-variant">{teacher.qualification}</p>
                <p className="font-label text-label-md text-secondary-text mt-1">
                  {teacher.documents.length} credential document(s) on file ({isVerified ? 'admin reviewed' : 'pending admin review'})
                </p>
              </div>
              <div>
                <h3 className="font-title text-title-md text-navy mb-2">Teaching Experience</h3>
                <p className="font-body text-body-md text-on-surface-variant tabular-nums">
                  {teacher.experienceYears} years teaching school &amp; board curricula
                </p>
              </div>
              <div>
                <h3 className="font-title text-title-md text-navy mb-2">Subjects</h3>
                <div className="flex flex-wrap gap-1.5">
                  {teacher.subjects.map((s) => (
                    <StatusBadge key={s} label={s} tone="primary" />
                  ))}
                </div>
              </div>
              <div>
                <h3 className="font-title text-title-md text-navy mb-2">Classes &amp; Boards</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Classes {teacher.classes.join(', ')}
                </p>
                <p className="font-label text-label-md text-secondary-text mt-0.5">
                  {teacher.boards.join(' • ')}
                </p>
              </div>
            </section>

            {/* Student Reviews */}
            <section className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-navy">
                  Student Reviews ({teacherReviews.length})
                </h2>
                <span className="font-label text-label-md text-secondary-text">
                  Verified completed bookings only
                </span>
              </div>

              {teacherReviews.length === 0 ? (
                <p className="font-body text-body-md text-secondary-text">No student reviews published yet.</p>
              ) : (
                <div className="divide-y divide-outline">
                  {teacherReviews.map((rev) => (
                    <article key={rev.id} className="py-md first:pt-0 last:pb-0 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-title text-title-md text-navy">{rev.studentName}</p>
                        <span className="font-label text-label-md text-warning tabular-nums">
                          {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}
                        </span>
                      </div>
                      <p className="font-body text-body-md text-on-surface-variant">{rev.comment}</p>
                      <p className="font-label text-label-md text-secondary-text">{rev.dateLabel}</p>
                    </article>
                  ))}
                </div>
              )}

              {completedBooking ? (
                <form onSubmit={handleReviewSubmit} className="pt-md border-t border-outline flex flex-col gap-sm">
                  <h3 className="font-label text-label-lg text-navy">Write a Review (Completed Booking Eligible)</h3>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        aria-label={`Rate ${n} stars`}
                        className={`text-[22px] ${n <= rating ? 'text-warning' : 'text-outline-strong'}`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    required
                    minLength={4}
                    maxLength={1000}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share how this teacher helped improve your understanding..."
                    className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="self-start px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
                  >
                    {submitting ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              ) : (
                <div className="p-3 rounded-[8px] bg-surface-variant text-on-surface-variant font-body text-body-md">
                  Only students with a completed booking for {teacher.name} can submit a review.
                </div>
              )}
            </section>
          </div>

          {/* Right Action Card */}
          <aside className="lg:col-span-4 bg-surface border border-outline rounded-md p-lg shadow-sm flex flex-col gap-md lg:sticky lg:top-24">
            <div>
              <p className="font-label text-label-md text-secondary-text">Transparent Monthly Fee</p>
              <p className="font-headline text-headline-lg text-navy tabular-nums mt-0.5">
                {formatRupees(teacher.monthlyFee)}
                <span className="font-body text-body-md text-secondary-text"> / month</span>
              </p>
            </div>
            <div className="flex flex-col gap-2 py-md border-y border-outline text-body-md text-on-surface-variant">
              <p className="flex items-center justify-between gap-2">
                <span className="text-secondary-text">Teaching Modes</span>
                <span className="font-medium text-navy text-right">{teacher.modes.join(', ')}</span>
              </p>
              <p className="flex items-center justify-between gap-2">
                <span className="text-secondary-text">Availability</span>
                <span className="font-medium text-navy">{teacher.availability}</span>
              </p>
              <p className="flex items-center justify-between gap-2">
                <span className="text-secondary-text">Demo Class</span>
                <span className="font-medium text-success">
                  {teacher.demoAvailable ? '30-min Free Trial' : 'By Request'}
                </span>
              </p>
              <p className="flex items-center justify-between gap-2">
                <span className="text-secondary-text">City</span>
                <span className="font-medium text-navy">{teacher.city}</span>
              </p>
            </div>
            <div className="flex flex-col gap-sm">
              <button
                type="button"
                onClick={() => setBookingModalType('demo')}
                className="w-full py-2.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
              >
                Request Demo Class
              </button>
              <button
                type="button"
                onClick={() => setBookingModalType('tuition')}
                className="w-full py-2.5 rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant font-label text-label-lg"
              >
                Book Tuition
              </button>
            </div>
            <p className="font-label text-label-md text-secondary-text text-center">
              Private contact details are protected until a booking is confirmed.
            </p>
          </aside>
        </div>
      </main>

      <DemoBookingModal
        teacher={bookingModalType ? teacher : null}
        type={bookingModalType || 'demo'}
        onClose={() => setBookingModalType(null)}
      />
    </div>
  );
};
