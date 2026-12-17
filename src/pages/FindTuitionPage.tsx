import React, { useEffect, useMemo, useState } from 'react';
import { Avatar, BrandLogo, EmptyState, Icon, StatusBadge, toneForStatus } from '../components/UI';
import { DemoBookingModal } from '../components/DemoBookingModal';
import { PortalLoginMenu } from '../components/PortalLoginMenu';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import type { TeacherProfile } from '../types';
import { formatRupees } from '../utils/validation';

const PAGE_SIZE = 4;

export const FindTuitionPage: React.FC = () => {
  const { teachers, advertisements, favorites, compareIds, toggleFavorite, toggleCompare, taxonomy } = useApp();
  const { navigate, query } = useRouter();

  const [search, setSearch] = useState(query.get('q') || '');
  const [cls, setCls] = useState(query.get('class') || 'all');
  const [board, setBoard] = useState(query.get('board') || 'all');
  const [subject, setSubject] = useState(query.get('subject') || 'all');
  const [mode, setMode] = useState(query.get('mode') || 'all');
  const [location, setLocation] = useState(query.get('location') || 'all');
  const [minFee, setMinFee] = useState('');
  const [maxFee, setMaxFee] = useState('');
  const [minExp, setMinExp] = useState('0');
  const [minRating, setMinRating] = useState('0');
  const [availability, setAvailability] = useState('all');
  const [sortBy, setSortBy] = useState<'rating' | 'fee-asc' | 'fee-desc' | 'exp'>('rating');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);
  const [demoTeacher, setDemoTeacher] = useState<TeacherProfile | null>(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Sync incoming URL query changes
  useEffect(() => {
    const c = query.get('class');
    const s = query.get('subject');
    const m = query.get('mode');
    const b = query.get('board');
    const loc = query.get('location');
    if (c) setCls(c);
    if (s) setSubject(s);
    if (m) setMode(m);
    if (b) setBoard(b);
    if (loc) setLocation(loc);
  }, [query]);

  const resetFilters = () => {
    setSearch('');
    setCls('all');
    setBoard('all');
    setSubject('all');
    setMode('all');
    setLocation('all');
    setMinFee('');
    setMaxFee('');
    setMinExp('0');
    setMinRating('0');
    setAvailability('all');
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minF = minFee ? Number(minFee) : 0;
    const maxF = maxFee ? Number(maxFee) : Infinity;
    const minE = Number(minExp) || 0;
    const minR = Number(minRating) || 0;

    return teachers
      .filter((t) => t.verificationStatus !== 'Rejected')
      .filter((t) => {
        if (q) {
          const hay = `${t.name} ${t.qualification} ${t.subjects.join(' ')} ${t.city} ${t.centreName || ''} ${t.boards.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (cls !== 'all' && !t.classes.includes(cls)) return false;
        if (board !== 'all' && !t.boards.includes(board as TeacherProfile['boards'][number])) return false;
        if (subject !== 'all' && !t.subjects.includes(subject)) return false;
        if (mode !== 'all' && !t.modes.includes(mode as TeacherProfile['modes'][number])) return false;
        if (location !== 'all' && t.city !== location) return false;
        if (t.monthlyFee < minF || t.monthlyFee > maxF) return false;
        if (t.experienceYears < minE) return false;
        if (t.rating < minR) return false;
        if (availability !== 'all' && t.availabilitySlot !== availability) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'fee-asc') return a.monthlyFee - b.monthlyFee;
        if (sortBy === 'fee-desc') return b.monthlyFee - a.monthlyFee;
        if (sortBy === 'exp') return b.experienceYears - a.experienceYears;
        return b.rating - a.rating;
      });
  }, [teachers, search, cls, board, subject, mode, location, minFee, maxFee, minExp, minRating, availability, sortBy]);

  useEffect(() => {
    setPage(1);
  }, [search, cls, board, subject, mode, location, minFee, maxFee, minExp, minRating, availability, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const approvedAds = advertisements.filter((a) => a.status === 'Approved');

  const formatClassRange = (classes: string[]) => {
    if (!classes.length) return 'All Classes';
    if (classes.length === 1) return `Class ${classes[0]}`;
    return `Classes ${classes[0]}–${classes[classes.length - 1]}`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-surface border-b border-outline">
        <div className="max-w-7xl mx-auto px-md lg:px-xl h-16 flex items-center justify-between gap-md">
          <BrandLogo onClick={() => navigate('/')} />
          <nav className="hidden md:flex items-center gap-lg" aria-label="Marketplace navigation">
            <button type="button" onClick={() => navigate('/home')} className="font-label text-label-lg text-on-surface-variant hover:text-primary whitespace-nowrap">
              Home
            </button>
            <button type="button" onClick={() => navigate('/find-tuition')} className="font-label text-label-lg text-primary whitespace-nowrap">
              Find Tuition
            </button>
            <button type="button" onClick={() => navigate('/student')} className="font-label text-label-lg text-on-surface-variant hover:text-primary whitespace-nowrap">
              Student Dashboard
            </button>
            <button type="button" onClick={() => navigate('/parent')} className="font-label text-label-lg text-on-surface-variant hover:text-primary whitespace-nowrap">
              Parent Portal
            </button>
          </nav>
          <div className="flex items-center gap-sm">
            <PortalLoginMenu />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-md lg:px-xl py-xl">
        {/* Breadcrumb & Header */}
        <div className="mb-lg flex flex-col sm:flex-row sm:items-end justify-between gap-md">
          <div>
            <p className="font-label text-label-md text-secondary-text mb-1">
              <button type="button" onClick={() => navigate('/home')} className="hover:text-primary">
                Home
              </button>{' '}
              / Find Tuition
            </p>
            <h1 className="font-headline text-headline-lg text-navy">Find the Right Tuition for You</h1>
          </div>
          <div className="flex flex-wrap items-center gap-sm">
            <button
              type="button"
              onClick={() => setShowMobileFilters((v) => !v)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-outline-strong bg-surface text-navy font-label text-label-md"
            >
              <Icon name="tune" className="text-[18px]" />
              <span>Filters</span>
            </button>
            <span className="px-3 py-1.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md tabular-nums">
              Compare: {compareIds.length} / 3
            </span>
            <button
              type="button"
              onClick={() => navigate('/compare')}
              className="px-4 py-2 rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant font-label text-label-lg whitespace-nowrap"
            >
              Compare Selected
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          {/* Left Filter Sidebar */}
          <aside
            className={`${
              showMobileFilters ? 'flex' : 'hidden'
            } lg:flex lg:col-span-3 bg-surface border border-outline rounded-md p-lg flex-col gap-md`}
          >
            <div className="flex items-center justify-between pb-sm border-b border-outline">
              <h2 className="font-title text-title-md text-navy">Search Filters</h2>
              <button
                type="button"
                onClick={resetFilters}
                className="font-label text-label-md text-primary hover:underline"
              >
                Reset All
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Class</span>
              <select value={cls} onChange={(e) => setCls(e.target.value)} className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary">
                <option value="all">All Classes (8th–12th)</option>
                {['8', '9', '10', '11', '12'].map((c) => (
                  <option key={c} value={c}>Class {c}</option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Education Board</span>
              <select value={board} onChange={(e) => setBoard(e.target.value)} className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary">
                <option value="all">All Boards</option>
                {taxonomy.boards.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Subject</span>
              <select value={subject} onChange={(e) => setSubject(e.target.value)} className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary">
                <option value="all">All Subjects</option>
                {taxonomy.subjects.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Teaching Mode</span>
              <select value={mode} onChange={(e) => setMode(e.target.value)} className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary">
                <option value="all">All Modes</option>
                <option value="Home Tuition">Home Tuition</option>
                <option value="Tuition Centre">Tuition Centre</option>
                <option value="Live Online">Live Online</option>
                <option value="Recorded Course">Recorded Course</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Location</span>
              <select value={location} onChange={(e) => setLocation(e.target.value)} className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary">
                <option value="all">All Cities</option>
                {taxonomy.cities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Min Fee (₹)</span>
                <input
                  type="number"
                  min={0}
                  value={minFee}
                  onChange={(e) => setMinFee(e.target.value)}
                  placeholder="1000"
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface tabular-nums focus:border-primary w-full"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Max Fee (₹)</span>
                <input
                  type="number"
                  min={0}
                  value={maxFee}
                  onChange={(e) => setMaxFee(e.target.value)}
                  placeholder="5000"
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface tabular-nums focus:border-primary w-full"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Minimum Experience</span>
              <select value={minExp} onChange={(e) => setMinExp(e.target.value)} className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary">
                <option value="0">Any Experience</option>
                <option value="3">3+ Years</option>
                <option value="5">5+ Years</option>
                <option value="10">10+ Years</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Minimum Rating</span>
              <select value={minRating} onChange={(e) => setMinRating(e.target.value)} className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary">
                <option value="0">Any Rating</option>
                <option value="4.5">4.5 ★ &amp; above</option>
                <option value="4.0">4.0 ★ &amp; above</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Availability</span>
              <select value={availability} onChange={(e) => setAvailability(e.target.value)} className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary">
                <option value="all">Any Slot</option>
                <option value="Evening">Weekday Evenings (4 PM – 8 PM)</option>
                <option value="Morning">Morning Batches (6 AM – 8 AM)</option>
                <option value="Weekend">Weekends</option>
              </select>
            </label>
          </aside>

          {/* Main Results Area */}
          <section className="lg:col-span-9 flex flex-col gap-lg min-w-0">
            {/* Search + Sort + View Bar */}
            <div className="bg-surface border border-outline rounded-md p-md flex flex-col sm:flex-row sm:items-center justify-between gap-md">
              <div className="relative flex-1">
                <Icon
                  name="search"
                  className="text-[20px] text-secondary-text absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by teacher name, subject, or locality (e.g. Anil Kumar, Shivamogga)..."
                  className="w-full rounded-[8px] border border-outline-strong bg-surface pl-10 pr-3 py-2 text-body-md text-on-surface placeholder:text-secondary-text focus:border-primary"
                />
              </div>
              <div className="flex items-center gap-sm shrink-0">
                <select
                  aria-label="Sort results"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-on-surface focus:border-primary"
                >
                  <option value="rating">Sort: Highest Rating</option>
                  <option value="fee-asc">Fees: Low to High</option>
                  <option value="fee-desc">Fees: High to Low</option>
                  <option value="exp">Experience: Most Years</option>
                </select>
                <div className="inline-flex rounded-[8px] border border-outline overflow-hidden">
                  <button
                    type="button"
                    aria-label="Grid view"
                    onClick={() => setViewMode('grid')}
                    className={`px-2.5 py-2 ${
                      viewMode === 'grid'
                        ? 'bg-primary-container text-primary'
                        : 'bg-surface text-on-surface-variant hover:bg-surface-variant'
                    }`}
                  >
                    <Icon name="grid_view" className="text-[18px]" />
                  </button>
                  <button
                    type="button"
                    aria-label="List view"
                    onClick={() => setViewMode('list')}
                    className={`px-2.5 py-2 ${
                      viewMode === 'list'
                        ? 'bg-primary-container text-primary'
                        : 'bg-surface text-on-surface-variant hover:bg-surface-variant'
                    }`}
                  >
                    <Icon name="view_list" className="text-[18px]" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2">
              <p className="font-body text-body-md text-secondary-text tabular-nums">
                Showing {paged.length} of {filtered.length} demonstration teachers
              </p>
              <p className="font-label text-label-md text-secondary-text">
                Unverified teachers are clearly marked pending review
              </p>
            </div>

            {/* Teacher Results */}
            {paged.length === 0 ? (
              <EmptyState
                icon="search_off"
                title="No matching teachers found"
                description="Try broadening your location, subject, or monthly fee range."
                actionLabel="Reset Filters"
                onAction={resetFilters}
              />
            ) : (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 gap-lg items-stretch'
                    : 'flex flex-col gap-md'
                }
              >
                {paged.map((teacher) => {
                  const isVerified = teacher.verificationStatus === 'Verified';
                  const isFav = favorites.includes(teacher.id);
                  const isCompared = compareIds.includes(teacher.id);
                  return (
                    <article
                      key={teacher.id}
                      className={`bg-surface border border-outline rounded-md p-lg shadow-sm flex ${
                        viewMode === 'list'
                          ? 'flex-col md:flex-row md:items-center justify-between gap-lg'
                          : 'flex-col justify-between gap-md'
                      }`}
                    >
                      <div className="flex flex-col gap-md flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-sm">
                          <button
                            type="button"
                            onClick={() => navigate(`/teachers/${teacher.id}`)}
                            className="flex items-center gap-3 text-left min-w-0"
                          >
                            <Avatar src={teacher.avatarUrl} name={teacher.name} size="lg" />
                            <div className="min-w-0">
                              <h3 className="font-title text-title-md text-navy hover:text-primary truncate">
                                {teacher.name}
                              </h3>
                              <p className="font-body text-body-md text-secondary-text truncate">
                                {teacher.qualification} • {teacher.experienceYears} yrs exp
                              </p>
                            </div>
                          </button>
                          <StatusBadge
                            label={isVerified ? 'Verified' : 'Verification Pending'}
                            {...toneForStatus(isVerified ? 'Verified' : 'Verification Pending')}
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md">
                            {teacher.subjects.slice(0, 2).join(' & ')}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-surface-variant text-on-surface-variant font-label text-label-md">
                            {formatClassRange(teacher.classes)}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-surface-variant text-on-surface-variant font-label text-label-md">
                            {teacher.boards
                              .map((b) => (b === 'Karnataka State Board' ? 'State' : b))
                              .join(', ')}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-sm text-body-md text-on-surface-variant">
                          <p>
                            <strong className="text-navy">Mode:</strong> {teacher.modes.join(' & ')}
                          </p>
                          <p>
                            <strong className="text-navy">Location:</strong> {teacher.city}
                          </p>
                          <p>
                            <strong className="text-navy">Availability:</strong> {teacher.availability}
                          </p>
                          <p className="tabular-nums">
                            <strong className="text-navy">Rating:</strong>{' '}
                            {teacher.reviewCount > 0
                              ? `★ ${teacher.rating.toFixed(1)} (${teacher.reviewCount})`
                              : 'New tutor'}
                          </p>
                        </div>
                      </div>

                      <div
                        className={`${
                          viewMode === 'list'
                            ? 'md:w-64 md:border-l md:border-t-0 md:pl-lg md:pt-0'
                            : 'pt-md border-t'
                        } border-outline flex flex-col gap-sm shrink-0`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-title text-title-md text-navy tabular-nums">
                            {formatRupees(teacher.monthlyFee)}/month
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void toggleFavorite(teacher)}
                              aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                              className={`w-9 h-9 rounded-[8px] border flex items-center justify-center transition-colors ${
                                isFav
                                  ? 'border-error/30 bg-error-container text-error'
                                  : 'border-outline bg-surface text-on-surface-variant hover:text-primary'
                              }`}
                            >
                              <Icon name={isFav ? 'favorite' : 'favorite_border'} filled={isFav} className="text-[18px]" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleCompare(teacher.id)}
                              className={`px-3 py-1.5 rounded-[8px] border font-label text-label-md whitespace-nowrap ${
                                isCompared
                                  ? 'border-primary bg-primary-container text-primary'
                                  : 'border-outline-strong bg-surface text-navy hover:bg-surface-variant'
                              }`}
                            >
                              {isCompared ? 'Added ✓' : 'Compare'}
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-sm">
                          <button
                            type="button"
                            onClick={() => navigate(`/teachers/${teacher.id}`)}
                            className="text-center px-3 py-2 rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant font-label text-label-lg whitespace-nowrap"
                          >
                            View Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => setDemoTeacher(teacher)}
                            className="px-3 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg whitespace-nowrap"
                          >
                            Request Demo
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {filtered.length > 0 && (
              <nav className="flex items-center justify-between pt-md border-t border-outline" aria-label="Pagination">
                <p className="font-body text-body-md text-secondary-text tabular-nums">
                  Page {page} of {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-[8px] border border-outline bg-surface text-navy disabled:text-secondary-text disabled:opacity-50 font-label text-label-md"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPage(n)}
                      className={`px-3 py-1.5 rounded-[8px] font-label text-label-md tabular-nums ${
                        n === page
                          ? 'bg-primary text-on-primary'
                          : 'border border-outline bg-surface text-navy hover:bg-surface-variant'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded-[8px] border border-outline bg-surface text-navy disabled:text-secondary-text disabled:opacity-50 font-label text-label-md"
                  >
                    Next
                  </button>
                </div>
              </nav>
            )}

            {/* Approved Tuition Advertisements */}
            {approvedAds.length > 0 && (
              <section className="pt-lg border-t border-outline flex flex-col gap-md">
                <div>
                  <h2 className="font-headline text-headline-sm text-navy">Approved Tuition Batches</h2>
                  <p className="font-body text-body-md text-secondary-text">
                    Admin-reviewed batch listings currently open for enrollment.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                  {approvedAds.map((ad) => {
                    const adTeacher = teachers.find((t) => t.id === ad.teacherId);
                    return (
                      <div key={ad.id} className="bg-surface border border-outline rounded-md p-md flex flex-col justify-between gap-sm">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-title text-title-md text-navy">{ad.title}</h3>
                            <StatusBadge label={ad.mode} tone="primary" />
                          </div>
                          <p className="font-label text-label-md text-secondary-text mt-0.5">
                            {ad.teacherName} • {ad.className} • {ad.board} • {ad.city}
                          </p>
                          <p className="font-body text-body-md text-on-surface-variant mt-2">{ad.description}</p>
                        </div>
                        <div className="pt-sm border-t border-outline flex items-center justify-between gap-2">
                          <div>
                            <p className="font-title text-title-md text-navy tabular-nums">
                              {formatRupees(ad.monthlyFee)}/mo
                            </p>
                            <p className="font-label text-label-md text-secondary-text">{ad.availability}</p>
                          </div>
                          {adTeacher && (
                            <button
                              type="button"
                              onClick={() => navigate(`/teachers/${adTeacher.id}`)}
                              className="px-3 py-1.5 rounded-[8px] border border-outline-strong text-navy hover:bg-surface-variant font-label text-label-md"
                            >
                              View Tutor
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </section>
        </div>
      </main>

      <DemoBookingModal teacher={demoTeacher} type="demo" onClose={() => setDemoTeacher(null)} />
    </div>
  );
};
