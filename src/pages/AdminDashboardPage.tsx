import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell';
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  Icon,
  Modal,
  StatusBadge,
  toneForStatus,
} from '../components/UI';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { ANALYTICS_SERIES } from '../data/demoData';
import type {
  AdStatus,
  Advertisement,
  Complaint,
  TeacherProfile,
  VerificationStatus,
} from '../types';
import { formatRupees } from '../utils/validation';

export const AdminDashboardPage: React.FC = () => {
  const { navigate, query } = useRouter();
  const {
    isAdmin,
    firebaseUser,
    teachers,
    advertisements,
    courses,
    bookings,
    reviews,
    complaints,
    platformUsers,
    auditLogs,
    taxonomy,
    updateTeacherVerification,
    reviewAdvertisement,
    approveCourse,
    moderateReview,
    updateComplaint,
    toggleUserStatus,
    addTaxonomyItem,
    removeTaxonomyItem,
    resetDemoData,
    signOutUser,
    toast,
  } = useApp();

  const [activeSection, setActiveSection] = useState<string>(query.get('section') || 'dashboard');
  useEffect(() => {
    setActiveSection(query.get('section') || 'dashboard');
  }, [query]);

  const selectSection = (id: string) => {
    setActiveSection(id);
    navigate(id === 'dashboard' ? '/admin' : `/admin?section=${id}`);
  };

  // Filters & modals
  const [verifyFilter, setVerifyFilter] = useState('All');
  const [docsTeacher, setDocsTeacher] = useState<TeacherProfile | null>(null);
  const [teacherAction, setTeacherAction] = useState<{
    teacher: TeacherProfile;
    status: VerificationStatus;
  } | null>(null);
  const [adminNoteInput, setAdminNoteInput] = useState('');

  const [adFilter, setAdFilter] = useState('All');
  const [adAction, setAdAction] = useState<{ ad: Advertisement; status: AdStatus } | null>(null);

  const [userRoleTab, setUserRoleTab] = useState<'all' | 'student' | 'parent' | 'teacher'>('all');
  const [userSearch, setUserSearch] = useState('');

  const [bookingFilter, setBookingFilter] = useState('All');
  const [complaintFilter, setComplaintFilter] = useState('All');
  const [resolveTarget, setResolveTarget] = useState<Complaint | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');

  const [newSubject, setNewSubject] = useState('');
  const [newClass, setNewClass] = useState('');
  const [newBoard, setNewBoard] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  // Derived queues
  const pendingTeachers = useMemo(
    () =>
      teachers.filter(
        (t) =>
          t.verificationStatus === 'Pending' ||
          t.verificationStatus === 'Under Review' ||
          t.verificationStatus === 'Correction Required',
      ),
    [teachers],
  );
  const pendingAds = useMemo(
    () => advertisements.filter((a) => a.status === 'Pending Approval'),
    [advertisements],
  );
  const approvedAds = useMemo(
    () => advertisements.filter((a) => a.status === 'Approved'),
    [advertisements],
  );
  const openComplaints = useMemo(
    () => complaints.filter((c) => c.status !== 'Resolved'),
    [complaints],
  );

  // Dynamic baseline KPIs matching Stitch dashboard + live deltas
  const kpis = [
    {
      label: 'Total Students',
      value: (1240 + Math.max(0, platformUsers.filter((u) => u.role === 'student').length - 4)).toLocaleString('en-IN'),
      tone: 'text-navy',
    },
    {
      label: 'Total Parents',
      value: (890 + Math.max(0, platformUsers.filter((u) => u.role === 'parent').length - 3)).toLocaleString('en-IN'),
      tone: 'text-navy',
    },
    {
      label: 'Total Teachers',
      value: (312 + Math.max(0, teachers.length - 6)).toLocaleString('en-IN'),
      tone: 'text-navy',
    },
    {
      label: 'Pending Verifications',
      value: String(Math.max(0, 6 + (pendingTeachers.length - 2))),
      tone: 'text-warning',
    },
    {
      label: 'Pending Advertisements',
      value: String(Math.max(0, 9 + (pendingAds.length - 2))),
      tone: 'text-warning',
    },
    {
      label: 'Active Listings',
      value: String(Math.max(0, 428 + (approvedAds.length - 2))),
      tone: 'text-success',
    },
    {
      label: 'Total Bookings',
      value: String(Math.max(0, 954 + (bookings.length - 6))),
      tone: 'text-primary',
    },
    {
      label: 'Open Complaints',
      value: String(openComplaints.length),
      tone: 'text-error',
    },
  ];

  const verificationBreakdown = useMemo(() => {
    const counts: Record<string, number> = {
      Verified: 0,
      Pending: 0,
      'Under Review': 0,
      'Correction Required': 0,
      Rejected: 0,
    };
    teachers.forEach((t) => {
      counts[t.verificationStatus] = (counts[t.verificationStatus] || 0) + 1;
    });
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }, [teachers]);

  const handleConfirmTeacherAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherAction) return;
    await updateTeacherVerification(
      teacherAction.teacher.id,
      teacherAction.status,
      adminNoteInput.trim() || `Status updated to ${teacherAction.status}.`,
    );
    setTeacherAction(null);
    setAdminNoteInput('');
  };

  const handleConfirmAdAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adAction) return;
    await reviewAdvertisement(
      adAction.ad.id,
      adAction.status,
      adminNoteInput.trim() || `Status updated to ${adAction.status}.`,
    );
    setAdAction(null);
    setAdminNoteInput('');
  };

  const handleResolveComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolveTarget) return;
    await updateComplaint(
      resolveTarget.id,
      'Resolved',
      resolutionNote.trim() || 'Reviewed and resolved by administrator.',
    );
    setResolveTarget(null);
    setResolutionNote('');
  };

  const navItems: SidebarNavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    {
      id: 'verification',
      label: 'Teacher Verification',
      icon: 'verified_user',
      badge: pendingTeachers.length || undefined,
      badgeTone: 'warning',
    },
    {
      id: 'ads',
      label: 'Ad Approvals',
      icon: 'campaign',
      badge: pendingAds.length || undefined,
      badgeTone: 'warning',
    },
    { id: 'courses', label: 'Course Approvals', icon: 'menu_book' },
    { id: 'users', label: 'User Management', icon: 'group' },
    { id: 'bookings', label: 'Bookings', icon: 'calendar_month' },
    { id: 'reviews', label: 'Reviews', icon: 'rate_review' },
    {
      id: 'complaints',
      label: 'Complaints',
      icon: 'report_problem',
      badge: openComplaints.length || undefined,
      badgeTone: 'error',
    },
    { id: 'taxonomy', label: 'Subjects & Boards', icon: 'category' },
    { id: 'reports', label: 'Reports & Analytics', icon: 'analytics' },
    { id: 'audit', label: 'Audit Logs', icon: 'history' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  const filteredTeachers = useMemo(() => {
    if (verifyFilter === 'All') return teachers;
    return teachers.filter((t) => t.verificationStatus === verifyFilter);
  }, [teachers, verifyFilter]);

  const filteredAds = useMemo(() => {
    if (adFilter === 'All') return advertisements;
    return advertisements.filter((a) => a.status === adFilter);
  }, [advertisements, adFilter]);

  const filteredUsers = useMemo(
    () =>
      platformUsers.filter(
        (u) =>
          (userRoleTab === 'all' || u.role === userRoleTab) &&
          (!userSearch.trim() ||
            u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
            u.city.toLowerCase().includes(userSearch.toLowerCase())),
      ),
    [platformUsers, userRoleTab, userSearch],
  );

  const filteredBookings = useMemo(() => {
    if (bookingFilter === 'All') return bookings;
    return bookings.filter((b) => b.status === bookingFilter);
  }, [bookings, bookingFilter]);

  const filteredComplaints = useMemo(() => {
    if (complaintFilter === 'All') return complaints;
    return complaints.filter((c) => c.status === complaintFilter);
  }, [complaints, complaintFilter]);

  return (
    <DashboardShell
      ariaLabel="Admin sidebar"
      adminVariant
      subtitle="Admin Console"
      items={navItems}
      activeId={activeSection}
      onSelect={selectSection}
      onLogout={async () => {
        await signOutUser();
        navigate('/admin-portal');
      }}
      headerLeft={
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="font-headline text-headline-sm text-navy truncate">
            Administrator Dashboard
          </h1>
          <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-variant text-navy font-label text-label-md whitespace-nowrap">
            Restricted Portal (No Public Sign-Up)
          </span>
        </div>
      }
      headerRight={
        <div className="flex items-center gap-2.5">
          <Avatar name="Admin" size="sm" tone="navy" />
          <span className="hidden md:inline font-label text-label-lg text-navy">
            {isAdmin ? firebaseUser?.email : 'Platform Admin'}
          </span>
        </div>
      }
    >
      {/* OVERVIEW */}
      {activeSection === 'dashboard' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
            {kpis.map((kpi) => (
              <article key={kpi.label} className="bg-surface border border-outline rounded-md p-md">
                <p className="font-label text-label-md text-secondary-text">{kpi.label}</p>
                <p className={`font-headline text-headline-md tabular-nums mt-1 ${kpi.tone}`}>
                  {kpi.value}
                </p>
              </article>
            ))}
          </div>

          {/* Teacher Verification Queue */}
          <section className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-title text-title-md text-navy">Teacher Verification Queue</h2>
                <p className="font-label text-label-md text-secondary-text">
                  Review qualification documents before approval ({pendingTeachers.length} awaiting review)
                </p>
              </div>
              <button
                type="button"
                onClick={() => selectSection('verification')}
                className="font-label text-label-md text-primary hover:underline"
              >
                View All Teachers
              </button>
            </div>
            {pendingTeachers.length === 0 ? (
              <p className="font-body text-body-md text-secondary-text py-4">
                All teacher applications in the queue have been reviewed.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                      <th className="px-4 py-2.5 font-label text-label-md">Teacher Name</th>
                      <th className="px-4 py-2.5 font-label text-label-md">Qualification &amp; Exp</th>
                      <th className="px-4 py-2.5 font-label text-label-md">Documents</th>
                      <th className="px-4 py-2.5 font-label text-label-md">Status</th>
                      <th className="px-4 py-2.5 font-label text-label-md text-right">Admin Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {pendingTeachers.map((t) => (
                      <tr key={t.id}>
                        <td className="px-4 py-3 font-medium text-navy">{t.name}</td>
                        <td className="px-4 py-3 text-on-surface-variant tabular-nums">
                          {t.qualification} • {t.experienceYears} yrs
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setDocsTeacher(t)}
                            className="text-primary font-label text-label-md hover:underline"
                          >
                            {t.documents.length === 1
                              ? 'View Degree PDF'
                              : `View ${t.documents.length} Docs`}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            label={t.verificationStatus}
                            {...toneForStatus(t.verificationStatus)}
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void updateTeacherVerification(
                                  t.id,
                                  'Verified',
                                  'Qualification documents verified.',
                                )
                              }
                              className="px-3 py-1.5 rounded-[8px] bg-success text-on-primary font-label text-label-md"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setTeacherAction({ teacher: t, status: 'Correction Required' });
                                setAdminNoteInput('');
                              }}
                              className="px-3 py-1.5 rounded-[8px] border border-outline-strong text-navy hover:bg-surface-variant font-label text-label-md whitespace-nowrap"
                            >
                              Request Corrections
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setTeacherAction({ teacher: t, status: 'Rejected' });
                                setAdminNoteInput('');
                              }}
                              className="px-3 py-1.5 rounded-[8px] bg-error text-on-error font-label text-label-md"
                            >
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Pending Advertisement Approvals */}
          <section className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-navy">
                Pending Advertisement Approvals ({pendingAds.length})
              </h2>
              <button
                type="button"
                onClick={() => selectSection('ads')}
                className="font-label text-label-md text-primary hover:underline"
              >
                All Listings
              </button>
            </div>
            {pendingAds.length === 0 ? (
              <p className="font-body text-body-md text-secondary-text py-4">
                No advertisements awaiting approval.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                      <th className="px-4 py-2.5 font-label text-label-md">Advertisement Title</th>
                      <th className="px-4 py-2.5 font-label text-label-md">Teacher</th>
                      <th className="px-4 py-2.5 font-label text-label-md">Class &amp; Subject</th>
                      <th className="px-4 py-2.5 font-label text-label-md">Fees</th>
                      <th className="px-4 py-2.5 font-label text-label-md text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {pendingAds.map((ad) => (
                      <tr key={ad.id}>
                        <td className="px-4 py-3 font-medium text-navy">{ad.title}</td>
                        <td className="px-4 py-3 text-on-surface-variant">
                          {ad.teacherName} {ad.teacherVerified ? '(Verified)' : ''}
                        </td>
                        <td className="px-4 py-3 text-on-surface-variant">
                          {ad.className} • {ad.subject}
                        </td>
                        <td className="px-4 py-3 text-navy tabular-nums">
                          {formatRupees(ad.monthlyFee)}/mo
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void reviewAdvertisement(
                                  ad.id,
                                  'Approved',
                                  'Approved for public marketplace.',
                                )
                              }
                              className="px-3 py-1.5 rounded-[8px] bg-primary text-on-primary font-label text-label-md whitespace-nowrap"
                            >
                              Approve Listing
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAdAction({ ad, status: 'Rejected' });
                                setAdminNoteInput('');
                              }}
                              className="px-3 py-1.5 rounded-[8px] border border-outline-strong text-navy hover:bg-surface-variant font-label text-label-md whitespace-nowrap"
                            >
                              Request Changes
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Compact Analytics Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-lg">
            <section className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
              <h3 className="font-title text-title-md text-navy">Monthly Registrations &amp; Bookings</h3>
              <div className="w-full h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={ANALYTICS_SERIES} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fill: '#475569', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#475569', fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="students" name="Students" stroke="#2563EB" strokeWidth={2} />
                    <Line type="monotone" dataKey="bookings" name="Bookings" stroke="#12883E" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
              <h3 className="font-title text-title-md text-navy">Teacher Verification Breakdown</h3>
              <div className="w-full h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={verificationBreakdown} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="status" tick={{ fill: '#475569', fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#475569', fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Teachers" fill="#14213D" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </>
      )}

      {/* TEACHER VERIFICATION */}
      {activeSection === 'verification' && (
        <section className="flex flex-col gap-md">
          <div className="flex flex-wrap gap-2">
            {['All', 'Pending', 'Under Review', 'Correction Required', 'Verified', 'Rejected'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setVerifyFilter(st)}
                className={`px-3 py-1.5 rounded-[8px] border font-label text-label-md ${
                  verifyFilter === st
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface text-on-surface-variant border-outline'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="bg-surface border border-outline rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                    <th className="px-4 py-3 font-label text-label-md">Teacher</th>
                    <th className="px-4 py-3 font-label text-label-md">Subjects &amp; City</th>
                    <th className="px-4 py-3 font-label text-label-md">Documents</th>
                    <th className="px-4 py-3 font-label text-label-md">Status</th>
                    <th className="px-4 py-3 font-label text-label-md text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {filteredTeachers.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3 font-medium text-navy">
                        {t.name}
                        <p className="font-label text-label-md text-secondary-text">{t.qualification}</p>
                      </td>
                      <td className="px-4 py-3 text-on-surface-variant">
                        {t.subjects.join(', ')} • {t.city}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setDocsTeacher(t)}
                          className="text-primary font-label text-label-md hover:underline"
                        >
                          View {t.documents.length} Doc(s)
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={t.verificationStatus}
                          {...toneForStatus(t.verificationStatus)}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {t.verificationStatus !== 'Verified' && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateTeacherVerification(t.id, 'Verified', 'Verified by admin.')
                              }
                              className="px-3 py-1 rounded-[8px] bg-success text-on-primary font-label text-label-md"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setTeacherAction({ teacher: t, status: 'Correction Required' });
                              setAdminNoteInput(t.adminNotes || '');
                            }}
                            className="px-3 py-1 rounded-[8px] border border-outline-strong text-navy font-label text-label-md"
                          >
                            Corrections
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTeacherAction({ teacher: t, status: 'Rejected' });
                              setAdminNoteInput(t.adminNotes || '');
                            }}
                            className="px-3 py-1 rounded-[8px] bg-error text-on-error font-label text-label-md"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* AD APPROVALS */}
      {activeSection === 'ads' && (
        <section className="flex flex-col gap-md">
          <div className="flex flex-wrap gap-2">
            {['All', 'Pending Approval', 'Approved', 'Draft', 'Rejected', 'Suspended'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setAdFilter(st)}
                className={`px-3 py-1.5 rounded-[8px] border font-label text-label-md ${
                  adFilter === st
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface text-on-surface-variant border-outline'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="bg-surface border border-outline rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                    <th className="px-4 py-3 font-label text-label-md">Title</th>
                    <th className="px-4 py-3 font-label text-label-md">Teacher</th>
                    <th className="px-4 py-3 font-label text-label-md">Details</th>
                    <th className="px-4 py-3 font-label text-label-md">Status</th>
                    <th className="px-4 py-3 font-label text-label-md text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {filteredAds.map((ad) => (
                    <tr key={ad.id}>
                      <td className="px-4 py-3 font-medium text-navy">{ad.title}</td>
                      <td className="px-4 py-3 text-on-surface-variant">{ad.teacherName}</td>
                      <td className="px-4 py-3 text-on-surface-variant tabular-nums">
                        {ad.className} • {ad.subject} • {formatRupees(ad.monthlyFee)}/mo
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={ad.status} {...toneForStatus(ad.status)} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {ad.status !== 'Approved' && (
                            <button
                              type="button"
                              onClick={() =>
                                void reviewAdvertisement(ad.id, 'Approved', 'Approved by admin.')
                              }
                              className="px-3 py-1 rounded-[8px] bg-primary text-on-primary font-label text-label-md"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setAdAction({ ad, status: 'Rejected' });
                              setAdminNoteInput(ad.adminNote || '');
                            }}
                            className="px-3 py-1 rounded-[8px] border border-outline-strong text-navy font-label text-label-md"
                          >
                            Reject
                          </button>
                          {ad.status === 'Approved' && (
                            <button
                              type="button"
                              onClick={() => {
                                setAdAction({ ad, status: 'Suspended' });
                                setAdminNoteInput('');
                              }}
                              className="px-3 py-1 rounded-[8px] bg-error text-on-error font-label text-label-md"
                            >
                              Suspend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* COURSE APPROVALS */}
      {activeSection === 'courses' && (
        <section className="flex flex-col gap-md">
          {courses.map((c) => (
            <article
              key={c.id}
              className="bg-surface border border-outline rounded-md p-lg flex flex-wrap items-center justify-between gap-md"
            >
              <div>
                <h3 className="font-title text-title-md text-navy">{c.title}</h3>
                <p className="font-label text-label-md text-secondary-text">
                  {c.teacherName} • {c.subject} • {c.className} • {c.mode} • {c.lessons.length} lessons
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={c.status} {...toneForStatus(c.status)} />
                {c.status === 'Pending Approval' && (
                  <button
                    type="button"
                    onClick={() => approveCourse(c.id)}
                    className="px-3 py-1.5 rounded-[8px] bg-success text-on-primary font-label text-label-md"
                  >
                    Approve Course
                  </button>
                )}
              </div>
            </article>
          ))}
        </section>
      )}

      {/* USER MANAGEMENT */}
      {activeSection === 'users' && (
        <section className="flex flex-col gap-md">
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <div className="flex gap-2">
              {(['all', 'student', 'parent', 'teacher'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setUserRoleTab(r)}
                  className={`px-3 py-1.5 rounded-[8px] border font-label text-label-md capitalize ${
                    userRoleTab === r
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface text-on-surface-variant border-outline'
                  }`}
                >
                  {r === 'all' ? 'All Users' : `${r}s`}
                </button>
              ))}
            </div>
            <input
              type="search"
              placeholder="Search name or city..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md w-64"
            />
          </div>
          <div className="bg-surface border border-outline rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                    <th className="px-4 py-3 font-label text-label-md">Name</th>
                    <th className="px-4 py-3 font-label text-label-md">Role</th>
                    <th className="px-4 py-3 font-label text-label-md">City</th>
                    <th className="px-4 py-3 font-label text-label-md">Details</th>
                    <th className="px-4 py-3 font-label text-label-md">Status</th>
                    <th className="px-4 py-3 font-label text-label-md text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 font-medium text-navy">{u.name}</td>
                      <td className="px-4 py-3 capitalize text-on-surface-variant">{u.role}</td>
                      <td className="px-4 py-3 text-on-surface-variant">{u.city}</td>
                      <td className="px-4 py-3 text-secondary-text">
                        {u.classOrSubject} • {u.board}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={u.status} {...toneForStatus(u.status)} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleUserStatus(u.id)}
                          className="px-3 py-1 rounded-[8px] border border-outline-strong text-navy hover:bg-surface-variant font-label text-label-md"
                        >
                          {u.status === 'Active' ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* BOOKINGS */}
      {activeSection === 'bookings' && (
        <section className="flex flex-col gap-md">
          <div className="flex flex-wrap gap-2">
            {['All', 'Pending', 'Accepted', 'Confirmed', 'Completed', 'Cancelled'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setBookingFilter(st)}
                className={`px-3 py-1.5 rounded-[8px] border font-label text-label-md ${
                  bookingFilter === st
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface text-on-surface-variant border-outline'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="bg-surface border border-outline rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                    <th className="px-4 py-3 font-label text-label-md">Student</th>
                    <th className="px-4 py-3 font-label text-label-md">Teacher</th>
                    <th className="px-4 py-3 font-label text-label-md">Subject</th>
                    <th className="px-4 py-3 font-label text-label-md">Type</th>
                    <th className="px-4 py-3 font-label text-label-md">Date</th>
                    <th className="px-4 py-3 font-label text-label-md">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {filteredBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3 font-medium text-navy">{b.studentName}</td>
                      <td className="px-4 py-3 text-on-surface-variant">{b.teacherName}</td>
                      <td className="px-4 py-3 text-on-surface-variant">{b.subject}</td>
                      <td className="px-4 py-3 capitalize text-secondary-text">{b.type}</td>
                      <td className="px-4 py-3 text-secondary-text tabular-nums">{b.preferredDate}</td>
                      <td className="px-4 py-3">
                        <StatusBadge label={b.status} {...toneForStatus(b.status)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* REVIEWS */}
      {activeSection === 'reviews' && (
        <section className="flex flex-col gap-md">
          {reviews.map((r) => (
            <article
              key={r.id}
              className="bg-surface border border-outline rounded-md p-lg flex flex-wrap items-start justify-between gap-md"
            >
              <div className="max-w-2xl">
                <p className="font-title text-title-md text-navy">
                  {r.studentName} → {r.teacherName} ({r.rating}/5)
                </p>
                <p className="font-body text-body-md text-on-surface-variant mt-1">{r.comment}</p>
                <p className="font-label text-label-md text-secondary-text mt-1">{r.dateLabel}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={r.status} {...toneForStatus(r.status)} />
                <button
                  type="button"
                  onClick={() =>
                    void moderateReview(r.id, r.status === 'Published' ? 'Hidden' : 'Published')
                  }
                  className="px-3 py-1.5 rounded-[8px] border border-outline-strong text-navy font-label text-label-md"
                >
                  {r.status === 'Published' ? 'Hide' : 'Publish'}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* COMPLAINTS */}
      {activeSection === 'complaints' && (
        <section className="flex flex-col gap-md">
          <div className="flex gap-2">
            {['All', 'Open', 'In Review', 'Resolved'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setComplaintFilter(st)}
                className={`px-3 py-1.5 rounded-[8px] border font-label text-label-md ${
                  complaintFilter === st
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface text-on-surface-variant border-outline'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          {filteredComplaints.length === 0 ? (
            <EmptyState
              icon="check_circle"
              title="No complaints match"
              description="All reports in this filter are clear."
            />
          ) : (
            filteredComplaints.map((c) => (
              <article key={c.id} className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-title text-title-md text-navy">{c.subject}</h3>
                  <StatusBadge label={c.status} {...toneForStatus(c.status)} />
                </div>
                <p className="font-body text-body-md text-on-surface-variant">{c.description}</p>
                <p className="font-label text-label-md text-secondary-text">
                  Reported by {c.reporterName} ({c.reporterRole}) • Ref: {c.targetName} • {c.dateLabel}
                </p>
                {c.resolutionNote && (
                  <p className="font-label text-label-md text-success">
                    Resolution: {c.resolutionNote}
                  </p>
                )}
                {c.status !== 'Resolved' && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setResolveTarget(c);
                        setResolutionNote(c.resolutionNote || '');
                      }}
                      className="px-3 py-1.5 rounded-[8px] bg-primary text-on-primary font-label text-label-md"
                    >
                      Mark Resolved
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </section>
      )}

      {/* TAXONOMY */}
      {activeSection === 'taxonomy' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
          {(
            [
              ['subjects', 'Subjects', newSubject, setNewSubject],
              ['classes', 'Classes', newClass, setNewClass],
              ['boards', 'Education Boards', newBoard, setNewBoard],
            ] as const
          ).map(([kind, label, val, setVal]) => (
            <section key={kind} className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
              <h2 className="font-title text-title-md text-navy">{label}</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!val.trim()) return;
                  addTaxonomyItem(kind, val.trim());
                  setVal('');
                  toast('success', `Added to ${label}`);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={val}
                  onChange={(e) => setVal(e.target.value)}
                  placeholder={`Add ${label.toLowerCase()}...`}
                  className="flex-1 rounded-[8px] border border-outline-strong bg-surface text-body-md min-w-0"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-[8px] bg-primary text-on-primary font-label text-label-md shrink-0"
                >
                  Add
                </button>
              </form>
              <ul className="divide-y divide-outline">
                {taxonomy[kind].map((item) => (
                  <li key={item} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-body text-body-md text-navy">{item}</span>
                    <button
                      type="button"
                      onClick={() => removeTaxonomyItem(kind, item)}
                      aria-label={`Remove ${item}`}
                      className="text-secondary-text hover:text-error"
                    >
                      <Icon name="close" className="text-[16px]" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* REPORTS & ANALYTICS */}
      {activeSection === 'reports' && (
        <div className="flex flex-col gap-lg">
          <section className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
            <h2 className="font-title text-title-md text-navy">6-Month Growth Trend</h2>
            <div className="w-full h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ANALYTICS_SERIES}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fill: '#475569', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#475569', fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="students" name="New Students" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="teachers" name="New Teachers" fill="#14213D" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="bookings" name="Bookings" fill="#12883E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {/* AUDIT LOGS */}
      {activeSection === 'audit' && (
        <section className="bg-surface border border-outline rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                  <th className="px-4 py-3 font-label text-label-md">Timestamp</th>
                  <th className="px-4 py-3 font-label text-label-md">Actor</th>
                  <th className="px-4 py-3 font-label text-label-md">Action</th>
                  <th className="px-4 py-3 font-label text-label-md">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 text-secondary-text tabular-nums whitespace-nowrap">
                      {log.timestampLabel}
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-sm text-navy">{log.actorEmail}</td>
                    <td className="px-4 py-3">
                      <StatusBadge label={log.action} tone="neutral" />
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* SETTINGS */}
      {activeSection === 'settings' && (
        <section className="max-w-2xl bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
          <h2 className="font-title text-title-md text-navy">Administrator Console Settings</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Public administrator registration is disabled. Firestore rules restrict privileged writes to verified admin accounts in <span className="font-mono text-mono-sm">/admins/&#123;uid&#125;</span> or the configured bootstrap admin email.
          </p>
          <div>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2 rounded-[8px] border border-outline-strong text-navy hover:bg-surface-variant font-label text-label-lg"
            >
              Reset Demonstration Data
            </button>
          </div>
        </section>
      )}

      {/* MODALS */}
      <Modal
        open={Boolean(docsTeacher)}
        onClose={() => setDocsTeacher(null)}
        title={docsTeacher ? `Documents — ${docsTeacher.name}` : 'Documents'}
        subtitle={docsTeacher ? `${docsTeacher.qualification} • Registered ${docsTeacher.registrationDate}` : undefined}
      >
        {docsTeacher && (
          <div className="flex flex-col gap-sm">
            {docsTeacher.documents.map((d, i) => (
              <div
                key={i}
                className="p-3 rounded-[8px] border border-outline bg-surface-variant flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Icon name="picture_as_pdf" className="text-primary text-[20px] shrink-0" />
                  <div className="min-w-0">
                    <p className="font-mono text-mono-sm text-navy truncate">{d.name}</p>
                    <p className="font-label text-label-md text-secondary-text">{d.type}</p>
                  </div>
                </div>
                <StatusBadge label={d.verified ? 'Verified' : 'Unverified'} tone={d.verified ? 'success' : 'warning'} />
              </div>
            ))}
            <p className="font-label text-label-md text-secondary-text pt-1">
              Demonstration document metadata preview.
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(teacherAction)}
        onClose={() => setTeacherAction(null)}
        title={teacherAction ? `${teacherAction.status} — ${teacherAction.teacher.name}` : 'Update Status'}
      >
        <form onSubmit={handleConfirmTeacherAction} className="flex flex-col gap-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Administrator Note</span>
            <textarea
              rows={3}
              required
              maxLength={500}
              value={adminNoteInput}
              onChange={(e) => setAdminNoteInput(e.target.value)}
              placeholder="Provide reason or requested corrections for the educator..."
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
            />
          </label>
          <div className="flex justify-end gap-sm">
            <button
              type="button"
              onClick={() => setTeacherAction(null)}
              className="px-4 py-2 rounded-[8px] border border-outline-strong text-navy font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
            >
              Confirm
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(adAction)}
        onClose={() => setAdAction(null)}
        title={adAction ? `${adAction.status} — ${adAction.ad.title}` : 'Review Listing'}
      >
        <form onSubmit={handleConfirmAdAction} className="flex flex-col gap-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Administrator Note</span>
            <textarea
              rows={3}
              required
              maxLength={500}
              value={adminNoteInput}
              onChange={(e) => setAdminNoteInput(e.target.value)}
              placeholder="Share feedback with the teacher..."
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
            />
          </label>
          <div className="flex justify-end gap-sm">
            <button
              type="button"
              onClick={() => setAdAction(null)}
              className="px-4 py-2 rounded-[8px] border border-outline-strong text-navy font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
            >
              Confirm
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
        title="Resolve Complaint"
        subtitle={resolveTarget?.subject}
      >
        <form onSubmit={handleResolveComplaint} className="flex flex-col gap-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Resolution Note</span>
            <textarea
              rows={3}
              required
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              placeholder="Document the resolution shared with the reporter..."
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
            />
          </label>
          <div className="flex justify-end gap-sm">
            <button
              type="button"
              onClick={() => setResolveTarget(null)}
              className="px-4 py-2 rounded-[8px] border border-outline-strong text-navy font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-[8px] bg-success text-on-primary font-label text-label-lg"
            >
              Resolve
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetDemoData}
        title="Reset Demonstration Data?"
        message="Restore all sample verification queues, listings, users, and audit logs to initial values?"
        confirmLabel="Reset Data"
        destructive
      />
    </DashboardShell>
  );
};

export default AdminDashboardPage;
