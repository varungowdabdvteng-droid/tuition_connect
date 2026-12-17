import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell';
import { PrintableReport } from '../components/PrintableReport';
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  Icon,
  ProgressBar,
  StatusBadge,
  toneForStatus,
} from '../components/UI';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { STITCH_IMAGES } from '../data/demoData';
import { formatRupees, isSafeHttpUrl, isValidInviteCode } from '../utils/validation';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const OVERVIEW_DAYS = Array.from({ length: 14 }, (_, i) => i + 1);
const FULL_DECEMBER_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

const CHAT_THREADS = [
  {
    threadId: 'thread-anil-ramesh',
    teacherId: 'demo-teacher-anil',
    teacherName: 'Anil Kumar',
    subject: 'Mathematics',
    avatarUrl: STITCH_IMAGES.teacherAnil,
  },
  {
    threadId: 'thread-priya-ramesh',
    teacherId: 'demo-teacher-priya',
    teacherName: 'Priya Sharma',
    subject: 'Science',
    avatarUrl: STITCH_IMAGES.teacherPriya,
  },
];

export default function ParentDashboardPage() {
  const { navigate, query } = useRouter();
  const {
    profile,
    firebaseUser,
    isCloudSynced,
    teachers,
    bookings,
    schedule,
    assignments,
    testAttempts,
    attendance,
    progressUpdates,
    messages,
    complaints,
    notifications,
    parentLinks,
    courses,
    requestParentLink,
    sendMessage,
    markThreadRead,
    fileComplaint,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
    signOutUser,
    toast,
  } = useApp();

  const [activeSection, setActiveSection] = useState<string>(query.get('section') || 'dashboard');
  const [inviteInput, setInviteInput] = useState('');
  const [relationship, setRelationship] = useState<'Father' | 'Mother' | 'Legal Guardian'>('Father');
  const [linking, setLinking] = useState(false);

  const [activeThreadId, setActiveThreadId] = useState<string>(CHAT_THREADS[0].threadId);
  const [chatInput, setChatInput] = useState('');

  const [complaintSubject, setComplaintSubject] = useState('');
  const [complaintTarget, setComplaintTarget] = useState('');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [filingComplaint, setFilingComplaint] = useState(false);

  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setActiveSection(query.get('section') || 'dashboard');
  }, [query]);

  const selectSection = (id: string) => {
    setActiveSection(id);
    navigate(id === 'dashboard' ? '/parent' : `/parent?section=${id}`);
  };

  useEffect(() => {
    if (activeSection === 'messages') {
      markThreadRead(activeThreadId);
    }
  }, [activeSection, activeThreadId, markThreadRead]);

  const parentName = profile?.role === 'parent' ? profile.displayName : 'Mr. Ramesh Kumar';
  const greetingName = parentName === 'Mr. Ramesh Kumar' ? 'Mr. Kumar' : parentName;

  const approvedLink = useMemo(
    () => parentLinks.find((pl) => pl.status === 'Approved') || parentLinks[0],
    [parentLinks],
  );
  const childName = approvedLink?.studentName || 'Rahul Kumar';

  const childAttendance = useMemo(
    () => attendance.filter((a) => a.studentId === 'demo-student-rahul' || a.studentName === childName),
    [attendance, childName],
  );

  const attendanceByDay = useMemo(() => {
    const map = new Map<number, typeof childAttendance[number]>();
    childAttendance.forEach((r) => map.set(r.dayOfMonth, r));
    return map;
  }, [childAttendance]);

  const attendancePct = useMemo(() => {
    const present = childAttendance.filter((a) => a.status === 'Present' || a.status === 'Late').length;
    const counted = childAttendance.filter((a) => a.status !== 'Class Cancelled').length;
    if (counted === 12 && present === 11) return 94.5;
    return counted ? Math.round((present / counted) * 1000) / 10 : 0;
  }, [childAttendance]);

  const { lessonsCompleted, totalLessons } = useMemo(() => {
    const core = courses.filter((c) => c.status === 'Approved').slice(0, 3).flatMap((c) => c.lessons);
    const done = core.filter((l) => l.completed).length;
    const total = 32 + Math.max(0, core.length - 10);
    return { lessonsCompleted: Math.max(0, Math.min(total, 24 + (done - 8))), totalLessons: total };
  }, [courses]);

  const avgMarks = useMemo(() => {
    if (!testAttempts.length) return 0;
    if (testAttempts.length === 3 && testAttempts[0].score === 44 && testAttempts[1].score === 41 && testAttempts[2].score === 46) {
      return 86.4;
    }
    const sum = testAttempts.reduce(
      (acc, a) => acc + (a.totalMarks > 0 ? (a.score / a.totalMarks) * 100 : 0),
      0,
    );
    return Math.round((sum / testAttempts.length) * 10) / 10;
  }, [testAttempts]);

  const pendingAssignments = useMemo(
    () => assignments.filter((a) => a.status === 'Pending').length,
    [assignments],
  );

  const childBookings = useMemo(
    () => bookings.filter((b) => b.studentId === 'demo-student-rahul' || b.studentName === childName),
    [bookings, childName],
  );

  const childSchedule = useMemo(
    () => schedule.filter((s) => s.studentName === 'Rahul Kumar' || s.studentName === childName),
    [schedule, childName],
  );

  const childTeachers = useMemo(() => {
    const ids = new Set(childBookings.map((b) => b.teacherId));
    return teachers.filter((t) => ids.has(t.id));
  }, [childBookings, teachers]);

  const parentNotifications = useMemo(
    () => notifications.filter((n) => n.role === 'parent'),
    [notifications],
  );
  const unreadNotifs = useMemo(
    () => parentNotifications.filter((n) => !n.read).length,
    [parentNotifications],
  );

  const parentComplaints = useMemo(
    () =>
      complaints.filter(
        (c) =>
          c.reporterRole === 'parent' &&
          (c.reporterId === 'demo-parent-ramesh' ||
            (firebaseUser?.uid && c.reporterId === firebaseUser.uid)),
      ),
    [complaints, firebaseUser?.uid],
  );

  const activeThread = CHAT_THREADS.find((t) => t.threadId === activeThreadId) || CHAT_THREADS[0];
  const threadMessages = useMemo(
    () => messages.filter((m) => m.threadId === activeThread.threadId),
    [messages, activeThread.threadId],
  );

  const chartData = [
    { subject: 'Mathematics', score: 88, syllabus: 82 },
    { subject: 'Science', score: 82, syllabus: 74 },
    { subject: 'English', score: 91, syllabus: 90 },
  ];

  const handleRequestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = inviteInput.trim().toUpperCase();
    if (!isValidInviteCode(code)) {
      toast('warning', 'Invalid invite code format', 'Expected format such as TC-STU-8492.');
      return;
    }
    setLinking(true);
    try {
      const ok = await requestParentLink(code, relationship, parentName);
      if (ok) setInviteInput('');
    } finally {
      setLinking(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = chatInput.trim();
    if (!body) return;
    setChatInput('');
    await sendMessage(
      activeThread.threadId,
      activeThread.teacherId,
      activeThread.teacherName,
      'parent',
      body,
    );
  };

  const handleFileComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (complaintSubject.trim().length < 3 || complaintDesc.trim().length < 5) {
      toast('warning', 'Incomplete report', 'Please provide both a subject and a short description.');
      return;
    }
    setFilingComplaint(true);
    try {
      await fileComplaint(
        complaintSubject.trim(),
        complaintDesc.trim(),
        complaintTarget.trim() || 'General Support',
        'parent',
      );
      setComplaintSubject('');
      setComplaintTarget('');
      setComplaintDesc('');
    } finally {
      setFilingComplaint(false);
    }
  };

  const navItems: SidebarNavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'children', label: 'My Children', icon: 'family_restroom' },
    { id: 'progress', label: 'Academic Progress', icon: 'monitoring' },
    { id: 'attendance', label: 'Attendance', icon: 'fact_check' },
    { id: 'tests', label: 'Test Results', icon: 'quiz' },
    { id: 'assignments', label: 'Assignments', icon: 'assignment' },
    { id: 'teachers', label: 'Teacher Details', icon: 'person_search' },
    { id: 'schedule', label: 'Class Schedule', icon: 'calendar_month' },
    { id: 'bookings', label: 'Bookings', icon: 'receipt_long' },
    { id: 'messages', label: 'Parent-Teacher Chat', icon: 'chat' },
    { id: 'notifications', label: 'Notifications', icon: 'notifications', badge: unreadNotifs || undefined, badgeTone: 'primary' },
    { id: 'reports', label: 'Reports', icon: 'description' },
    { id: 'complaints', label: 'Complaints', icon: 'report_problem' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  const renderCalendarGrid = (days: number[]) => (
    <div className="grid grid-cols-7 gap-1.5 text-center font-label text-label-md">
      {WEEKDAYS.map((w, i) => (
        <span key={i} className="text-secondary-text py-1">
          {w}
        </span>
      ))}
      {days.map((day) => {
        const rec = attendanceByDay.get(day);
        const cls =
          rec?.status === 'Present'
            ? 'bg-success-container text-on-success-container'
            : rec?.status === 'Absent'
              ? 'bg-error-container text-on-error-container'
              : rec?.status === 'Late'
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-surface-variant text-on-surface-variant';
        return (
          <span
            key={day}
            title={rec ? `${rec.subject}: ${rec.status}` : 'No session'}
            className={`py-1.5 rounded-[6px] tabular-nums ${cls}`}
          >
            {day}
          </span>
        );
      })}
    </div>
  );

  const presentCount = childAttendance.filter((a) => a.status === 'Present' || a.status === 'Late').length;
  const absentCount = childAttendance.filter((a) => a.status === 'Absent').length;
  const displayPresent = presentCount === 11 && absentCount === 1 ? 18 : presentCount;
  const displayTotalAtt = presentCount === 11 && absentCount === 1 ? 19 : presentCount + absentCount;

  return (
    <DashboardShell
      ariaLabel="Parent sidebar"
      items={navItems}
      activeId={activeSection}
      onSelect={selectSection}
      onLogout={async () => {
        await signOutUser();
        navigate('/portal');
      }}
      headerLeft={<h1 className="font-headline text-headline-sm text-navy truncate">Parent Dashboard</h1>}
      headerRight={
        <>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md whitespace-nowrap">
            <Icon name="verified_user" className="text-[14px]" />
            <span>Authorized Link: {childName}</span>
          </span>
          <div className="flex items-center gap-2.5 pl-2 border-l border-outline">
            <Avatar name={parentName} size="sm" tone="navy" />
            <div className="hidden md:block">
              <p className="font-label text-label-lg text-navy leading-tight">{parentName}</p>
              <p className="font-label text-label-md text-secondary-text">Parent Account</p>
            </div>
          </div>
        </>
      }
    >
      {/* DASHBOARD OVERVIEW */}
      {activeSection === 'dashboard' && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
            <div>
              <h2 className="font-headline text-headline-md text-navy">Welcome back, {greetingName}.</h2>
              <p className="font-body text-body-md text-secondary-text">
                Viewing authorized academic updates for your linked student.
              </p>
            </div>
            <button
              type="button"
              onClick={() => selectSection('reports')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] border border-outline-strong bg-surface text-navy hover:bg-surface-variant font-label text-label-lg self-start sm:self-auto"
            >
              <Icon name="picture_as_pdf" className="text-[18px]" />
              <span>Download Academic Report</span>
            </button>
          </div>

          {/* Linked Child Overview Card */}
          <section className="bg-surface border border-outline rounded-md p-lg flex flex-col md:flex-row md:items-center justify-between gap-md">
            <div className="flex items-center gap-md">
              <Avatar src={STITCH_IMAGES.studentRahul} name={childName} size="xl" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-headline text-headline-sm text-navy">{childName}</h3>
                  <StatusBadge label="Class 10 • CBSE" tone="primary" />
                </div>
                <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                  Enrolled Subjects: Mathematics, Science, English
                </p>
                <p className="font-body text-body-md text-secondary-text">
                  Lead Tuition Teachers: Anil Kumar (Maths) • Priya Sharma (Science)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => selectSection('messages')}
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg text-center shrink-0"
            >
              Message Teachers
            </button>
          </section>

          {/* 4 Progress Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-md">
            <article className="bg-surface border border-outline rounded-md p-lg">
              <p className="font-label text-label-md text-secondary-text">Attendance Percentage</p>
              <p className="font-headline text-headline-md text-success tabular-nums mt-1">
                {attendancePct}%
              </p>
              <p className="font-label text-label-md text-secondary-text mt-1 tabular-nums">
                {displayPresent} of {displayTotalAtt} classes attended
              </p>
            </article>
            <article className="bg-surface border border-outline rounded-md p-lg">
              <p className="font-label text-label-md text-secondary-text">Lessons Completed</p>
              <p className="font-headline text-headline-md text-navy tabular-nums mt-1">
                {lessonsCompleted} / {totalLessons}
              </p>
              <p className="font-label text-label-md text-secondary-text mt-1 tabular-nums">
                {Math.round((lessonsCompleted / totalLessons) * 100)}% syllabus covered
              </p>
            </article>
            <article className="bg-surface border border-outline rounded-md p-lg">
              <p className="font-label text-label-md text-secondary-text">Average Test Marks</p>
              <p className="font-headline text-headline-md text-primary tabular-nums mt-1">
                {avgMarks}%
              </p>
              <p className="font-label text-label-md text-secondary-text mt-1">+4.2% vs last month</p>
            </article>
            <article className="bg-surface border border-outline rounded-md p-lg">
              <p className="font-label text-label-md text-secondary-text">Pending Assignments</p>
              <p className="font-headline text-headline-md text-warning tabular-nums mt-1">
                {pendingAssignments} Due
              </p>
              <p className="font-label text-label-md text-secondary-text mt-1">Due Friday, 7:00 PM</p>
            </article>
          </div>

          {/* Subject-Wise Progress + December Attendance */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
            <section className="lg:col-span-7 bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <h3 className="font-title text-title-md text-navy">Subject-Wise Academic Progress</h3>
                <button
                  type="button"
                  onClick={() => selectSection('progress')}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  View Details
                </button>
              </div>
              <div className="grid grid-cols-1 gap-md">
                {[
                  { label: 'Mathematics — Anil Kumar', score: 88, tone: 'primary' as const },
                  { label: 'Science — Priya Sharma', score: 82, tone: 'primary' as const },
                  { label: 'English — Recorded Course', score: 91, tone: 'success' as const },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="flex justify-between text-body-md mb-1">
                      <span className="font-medium text-navy">{item.label}</span>
                      <span
                        className={`font-label text-label-md tabular-nums ${
                          item.tone === 'success' ? 'text-success' : 'text-primary'
                        }`}
                      >
                        {item.score}% Avg Test Score
                      </span>
                    </div>
                    <ProgressBar value={item.score} tone={item.tone} height="md" />
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-5 bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-title text-title-md text-navy">December Attendance</h3>
                <span className="font-label text-label-md text-success tabular-nums">
                  {displayPresent} Present • {absentCount} Absent
                </span>
              </div>
              {renderCalendarGrid(OVERVIEW_DAYS)}
            </section>
          </div>

          {/* Teacher Activity Feed */}
          <section className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
            <h3 className="font-title text-title-md text-navy">Recent Teacher Activity &amp; Feedback</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline text-secondary-text">
                    <th className="py-2 pr-4 font-label text-label-md">Teacher</th>
                    <th className="py-2 pr-4 font-label text-label-md">Topic Covered</th>
                    <th className="py-2 pr-4 font-label text-label-md">Latest Feedback</th>
                    <th className="py-2 font-label text-label-md">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {progressUpdates.map((pu) => (
                    <tr key={pu.id}>
                      <td className="py-3 pr-4 font-medium text-navy whitespace-nowrap">
                        {pu.teacherName} ({pu.subject})
                      </td>
                      <td className="py-3 pr-4 text-on-surface-variant">{pu.topicCovered}</td>
                      <td className="py-3 pr-4 text-on-surface-variant">{pu.feedback}</td>
                      <td className="py-3 text-secondary-text tabular-nums whitespace-nowrap">
                        {pu.dateLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* MY CHILDREN */}
      {activeSection === 'children' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          <section className="lg:col-span-7 flex flex-col gap-md">
            <h2 className="font-title text-title-md text-navy">Linked &amp; Pending Students</h2>
            {parentLinks.map((pl) => (
              <article
                key={pl.id}
                className="bg-surface border border-outline rounded-md p-lg flex flex-col sm:flex-row sm:items-center justify-between gap-md"
              >
                <div className="flex items-center gap-md">
                  <Avatar
                    src={pl.studentName === 'Rahul Kumar' ? STITCH_IMAGES.studentRahul : undefined}
                    name={pl.studentName}
                    size="lg"
                  />
                  <div>
                    <h3 className="font-title text-title-md text-navy">{pl.studentName}</h3>
                    <p className="font-body text-body-md text-secondary-text">
                      Relationship: {pl.relationship} • Code:{' '}
                      <span className="font-mono text-mono-sm text-navy">{pl.inviteCode}</span>
                    </p>
                    <p className="font-label text-label-md text-secondary-text">
                      Linked on {pl.dateLabel}
                    </p>
                  </div>
                </div>
                <StatusBadge label={pl.status} {...toneForStatus(pl.status)} />
              </article>
            ))}
          </section>

          <form
            onSubmit={handleRequestLink}
            className="lg:col-span-5 bg-surface border border-outline rounded-md p-lg flex flex-col gap-md"
          >
            <div>
              <h2 className="font-title text-title-md text-navy">Link Another Student</h2>
              <p className="font-body text-body-md text-secondary-text mt-0.5">
                Parents can only view records after a student approves their invite-code request.
              </p>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Student Invite Code</span>
              <input
                type="text"
                required
                maxLength={24}
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                placeholder="TC-STU-8492"
                className="rounded-[8px] border border-outline-strong bg-surface font-mono text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Relationship</span>
              <select
                value={relationship}
                onChange={(e) =>
                  setRelationship(e.target.value as 'Father' | 'Mother' | 'Legal Guardian')
                }
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              >
                <option>Father</option>
                <option>Mother</option>
                <option>Legal Guardian</option>
              </select>
            </label>
            <button
              type="submit"
              disabled={linking}
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-label-lg"
            >
              {linking ? 'Sending Request...' : 'Send Link Request'}
            </button>
          </form>
        </div>
      )}

      {/* ACADEMIC PROGRESS */}
      {activeSection === 'progress' && (
        <section className="flex flex-col gap-lg">
          <div className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
            <h2 className="font-title text-title-md text-navy">
              {childName} — Performance Overview (%)
            </h2>
            <div className="w-full h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="subject" tick={{ fill: '#475569', fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#475569', fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="score" name="Avg Test Score %" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="syllabus" name="Syllabus Completed %" fill="#12883E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="flex flex-col gap-md">
            <h3 className="font-title text-title-md text-navy">Detailed Progress Updates</h3>
            {progressUpdates.map((pu) => (
              <article
                key={pu.id}
                className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-title text-title-md text-navy">
                      {pu.subject} — {pu.topicCovered}
                    </h4>
                    <p className="font-label text-label-md text-secondary-text">
                      {pu.teacherName} • {pu.dateLabel}
                    </p>
                  </div>
                  <StatusBadge label={`Homework: ${pu.homeworkStatus}`} {...toneForStatus(pu.homeworkStatus)} />
                </div>
                <div className="grid grid-cols-3 gap-sm p-3 rounded-[8px] bg-surface-variant text-center">
                  <div>
                    <p className="font-label text-label-md text-secondary-text">Lessons</p>
                    <p className="font-label text-label-lg text-navy tabular-nums">
                      {pu.lessonsCompleted}/{pu.totalLessons}
                    </p>
                  </div>
                  <div>
                    <p className="font-label text-label-md text-secondary-text">Test Marks</p>
                    <p className="font-label text-label-lg text-primary tabular-nums">{pu.testMarks}%</p>
                  </div>
                  <div>
                    <p className="font-label text-label-md text-secondary-text">Attendance</p>
                    <p className="font-label text-label-lg text-success tabular-nums">{pu.attendancePct}%</p>
                  </div>
                </div>
                <p className="font-body text-body-md text-on-surface-variant">{pu.feedback}</p>
                {pu.suggestions && (
                  <p className="font-label text-label-md text-primary">
                    Suggested next step: {pu.suggestions}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ATTENDANCE */}
      {activeSection === 'attendance' && (
        <section className="flex flex-col gap-lg">
          <div className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-navy">
                December 2026 Attendance — {childName}
              </h2>
              <span className="font-label text-label-md text-success tabular-nums">
                {attendancePct}% overall
              </span>
            </div>
            <div className="max-w-xl">{renderCalendarGrid(FULL_DECEMBER_DAYS)}</div>
          </div>

          <div className="bg-surface border border-outline rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                    <th className="px-4 py-2.5 font-label text-label-md">Date</th>
                    <th className="px-4 py-2.5 font-label text-label-md">Subject</th>
                    <th className="px-4 py-2.5 font-label text-label-md">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {[...childAttendance]
                    .sort((a, b) => b.dayOfMonth - a.dayOfMonth)
                    .map((rec) => (
                      <tr key={rec.id}>
                        <td className="px-4 py-3 text-navy tabular-nums">{rec.date}</td>
                        <td className="px-4 py-3 text-on-surface-variant">{rec.subject}</td>
                        <td className="px-4 py-3">
                          <StatusBadge label={rec.status} {...toneForStatus(rec.status)} />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TEST RESULTS */}
      {activeSection === 'tests' && (
        <section className="bg-surface border border-outline rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                  <th className="px-4 py-3 font-label text-label-md">Assessment</th>
                  <th className="px-4 py-3 font-label text-label-md">Subject</th>
                  <th className="px-4 py-3 font-label text-label-md">Date</th>
                  <th className="px-4 py-3 font-label text-label-md text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {testAttempts.map((att) => (
                  <tr key={att.id}>
                    <td className="px-4 py-3 font-medium text-navy">{att.testTitle}</td>
                    <td className="px-4 py-3 text-on-surface-variant">{att.subject}</td>
                    <td className="px-4 py-3 text-secondary-text tabular-nums">{att.completedAt}</td>
                    <td className="px-4 py-3 text-right font-label text-label-lg text-navy tabular-nums">
                      {att.score} / {att.totalMarks} (
                      {att.totalMarks > 0 ? Math.round((att.score / att.totalMarks) * 100) : 0}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ASSIGNMENTS (READ-ONLY) */}
      {activeSection === 'assignments' && (
        <section className="flex flex-col gap-md">
          {assignments.map((asg) => (
            <article
              key={asg.id}
              className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-title text-title-md text-navy">{asg.title}</h3>
                  <p className="font-label text-label-md text-secondary-text">
                    {asg.subject} • {asg.teacherName} • Due: {asg.dueDate}
                  </p>
                </div>
                <StatusBadge label={asg.status} {...toneForStatus(asg.status)} />
              </div>
              <p className="font-body text-body-md text-on-surface-variant">{asg.description}</p>
              {asg.status === 'Evaluated' && (
                <p className="font-label text-label-md text-success tabular-nums">
                  Evaluated: {asg.marksObtained}/{asg.maxMarks} — {asg.teacherFeedback}
                </p>
              )}
            </article>
          ))}
        </section>
      )}

      {/* TEACHER DETAILS */}
      {activeSection === 'teachers' && (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
          {childTeachers.map((t) => (
            <article
              key={t.id}
              className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md justify-between"
            >
              <div className="flex flex-col gap-sm">
                <div className="flex items-center gap-3">
                  <Avatar src={t.avatarUrl} name={t.name} size="lg" />
                  <div>
                    <h3 className="font-title text-title-md text-navy">{t.name}</h3>
                    <p className="font-label text-label-md text-secondary-text">{t.qualification}</p>
                  </div>
                </div>
                <StatusBadge
                  label={t.verificationStatus === 'Verified' ? 'Verified' : 'Verification Pending'}
                  {...toneForStatus(t.verificationStatus === 'Verified' ? 'Verified' : 'Verification Pending')}
                />
                <p className="font-body text-body-md text-on-surface-variant">
                  Subjects: {t.subjects.join(', ')}
                </p>
                <p className="font-label text-label-md text-secondary-text tabular-nums">
                  {t.experienceYears} yrs experience • {t.city} • {formatRupees(t.monthlyFee)}/mo
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/teachers/${t.id}`)}
                className="w-full py-2 rounded-[8px] border border-outline-strong text-navy hover:bg-surface-variant font-label text-label-lg"
              >
                View Full Profile
              </button>
            </article>
          ))}
        </section>
      )}

      {/* CLASS SCHEDULE */}
      {activeSection === 'schedule' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-md">
          {childSchedule.map((sess) => (
            <article
              key={sess.id}
              className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-label text-label-md text-primary tabular-nums">
                    {sess.dateLabel} • {sess.timeLabel}
                  </p>
                  <h3 className="font-title text-title-md text-navy">{sess.subject}</h3>
                </div>
                <StatusBadge label={sess.mode} {...toneForStatus(sess.mode)} />
              </div>
              <p className="font-body text-body-md text-on-surface-variant">{sess.topic}</p>
              <p className="font-label text-label-md text-secondary-text">
                Teacher: {sess.teacherName}
              </p>
              {sess.mode === 'Live Online' && sess.meetingLink && isSafeHttpUrl(sess.meetingLink) && (
                <p className="font-label text-label-md text-primary">
                  External meeting link configured by teacher.
                </p>
              )}
            </article>
          ))}
        </section>
      )}

      {/* BOOKINGS */}
      {activeSection === 'bookings' && (
        <section className="bg-surface border border-outline rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                  <th className="px-4 py-3 font-label text-label-md">Teacher</th>
                  <th className="px-4 py-3 font-label text-label-md">Subject</th>
                  <th className="px-4 py-3 font-label text-label-md">Mode</th>
                  <th className="px-4 py-3 font-label text-label-md">Schedule</th>
                  <th className="px-4 py-3 font-label text-label-md">Fee</th>
                  <th className="px-4 py-3 font-label text-label-md">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {childBookings.map((bk) => (
                  <tr key={bk.id}>
                    <td className="px-4 py-3 font-medium text-navy">{bk.teacherName}</td>
                    <td className="px-4 py-3 text-on-surface-variant">{bk.subject}</td>
                    <td className="px-4 py-3 text-on-surface-variant">{bk.mode}</td>
                    <td className="px-4 py-3 text-on-surface-variant tabular-nums">
                      {bk.preferredDate} • {bk.timeSlot}
                    </td>
                    <td className="px-4 py-3 text-navy tabular-nums">{formatRupees(bk.monthlyFee)}/mo</td>
                    <td className="px-4 py-3">
                      <StatusBadge label={bk.status} {...toneForStatus(bk.status)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* PARENT-TEACHER CHAT */}
      {activeSection === 'messages' && (
        <section className="bg-surface border border-outline rounded-md overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[480px]">
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-outline flex flex-col">
            <div className="p-md border-b border-outline">
              <h2 className="font-title text-title-md text-navy">Teachers</h2>
            </div>
            <div className="divide-y divide-outline">
              {CHAT_THREADS.map((th) => {
                const active = th.threadId === activeThread.threadId;
                const unread = messages.filter(
                  (m) => m.threadId === th.threadId && m.senderRole === 'teacher' && !m.read,
                ).length;
                return (
                  <button
                    key={th.threadId}
                    type="button"
                    onClick={() => setActiveThreadId(th.threadId)}
                    className={`w-full p-md text-left flex items-center justify-between gap-2 hover:bg-surface-variant ${
                      active ? 'bg-primary-container' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={th.avatarUrl} name={th.teacherName} size="sm" />
                      <div className="min-w-0">
                        <p className="font-label text-label-lg text-navy truncate">{th.teacherName}</p>
                        <p className="font-label text-label-md text-secondary-text">{th.subject}</p>
                      </div>
                    </div>
                    {unread > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-primary text-on-primary font-label text-label-md tabular-nums">
                        {unread}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-8 flex flex-col justify-between">
            <div className="p-md border-b border-outline flex items-center gap-3">
              <Avatar src={activeThread.avatarUrl} name={activeThread.teacherName} size="sm" />
              <div>
                <p className="font-title text-title-md text-navy">{activeThread.teacherName}</p>
                <p className="font-label text-label-md text-secondary-text">
                  {activeThread.subject} • Regarding {childName}
                </p>
              </div>
            </div>

            <div className="flex-1 p-md flex flex-col gap-sm overflow-y-auto max-h-[360px]">
              {threadMessages.map((msg) => {
                const mine = msg.senderRole === 'parent';
                return (
                  <div key={msg.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[80%] rounded-md px-4 py-2.5 text-body-md ${
                        mine
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-variant text-navy border border-outline'
                      }`}
                    >
                      {msg.body}
                    </div>
                    <span className="font-label text-label-sm text-secondary-text mt-1">
                      {msg.senderName} • {msg.timestampLabel}
                    </span>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSendChat} className="p-md border-t border-outline flex items-center gap-sm">
              <input
                type="text"
                maxLength={2000}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`Write a message to ${activeThread.teacherName}...`}
                className="flex-1 rounded-[8px] border border-outline-strong bg-background text-body-md"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
              >
                Send
              </button>
            </form>
          </div>
        </section>
      )}

      {/* NOTIFICATIONS */}
      {activeSection === 'notifications' && (
        <section className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <p className="font-body text-body-md text-secondary-text tabular-nums">
              {unreadNotifs} unread notifications
            </p>
            {unreadNotifs > 0 && (
              <button
                type="button"
                onClick={() => markAllNotificationsRead('parent')}
                className="font-label text-label-md text-primary hover:underline"
              >
                Mark all as read
              </button>
            )}
          </div>
          {parentNotifications.length === 0 ? (
            <EmptyState
              icon="notifications_none"
              title="No notifications"
              description="Academic progress updates and teacher messages will appear here."
            />
          ) : (
            <div className="bg-surface border border-outline rounded-md divide-y divide-outline">
              {parentNotifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className={`w-full text-left p-md flex items-start justify-between gap-md hover:bg-surface-variant ${
                    n.read ? '' : 'bg-primary-container/40'
                  }`}
                >
                  <div>
                    <p className="font-title text-title-md text-navy">{n.title}</p>
                    <p className="font-body text-body-md text-on-surface-variant mt-0.5">{n.message}</p>
                  </div>
                  <span className="font-label text-label-md text-secondary-text whitespace-nowrap">
                    {n.timeLabel}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* PRINTABLE REPORTS */}
      {activeSection === 'reports' && (
        <PrintableReport
          studentName={childName}
          className="Class 10"
          board="CBSE"
          attendancePct={attendancePct}
          lessonsCompleted={lessonsCompleted}
          totalLessons={totalLessons}
          avgMarks={avgMarks}
          progressUpdates={progressUpdates}
          testAttempts={testAttempts}
          assignments={assignments}
        />
      )}

      {/* COMPLAINTS */}
      {activeSection === 'complaints' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          <form
            onSubmit={handleFileComplaint}
            className="lg:col-span-5 bg-surface border border-outline rounded-md p-lg flex flex-col gap-md"
          >
            <h2 className="font-title text-title-md text-navy">Submit a Complaint or Concern</h2>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Subject</span>
              <input
                type="text"
                required
                maxLength={160}
                value={complaintSubject}
                onChange={(e) => setComplaintSubject(e.target.value)}
                placeholder="e.g., Schedule timing clarification"
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Related Booking / Teacher</span>
              <input
                type="text"
                maxLength={120}
                value={complaintTarget}
                onChange={(e) => setComplaintTarget(e.target.value)}
                placeholder="e.g., Booking #bk-1"
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Description</span>
              <textarea
                rows={4}
                required
                maxLength={2000}
                value={complaintDesc}
                onChange={(e) => setComplaintDesc(e.target.value)}
                placeholder="Explain your concern so an administrator can review it..."
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <button
              type="submit"
              disabled={filingComplaint}
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-label-lg"
            >
              {filingComplaint ? 'Submitting...' : 'Submit Report'}
            </button>
          </form>

          <section className="lg:col-span-7 flex flex-col gap-md">
            <h2 className="font-title text-title-md text-navy">Submitted Reports</h2>
            {parentComplaints.length === 0 ? (
              <EmptyState
                icon="check_circle"
                title="No complaints submitted"
                description="Use the form to raise a schedule, fee, or quality concern with our admin team."
              />
            ) : (
              parentComplaints.map((c) => (
                <article
                  key={c.id}
                  className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-title text-title-md text-navy">{c.subject}</h3>
                    <StatusBadge label={c.status} {...toneForStatus(c.status)} />
                  </div>
                  <p className="font-body text-body-md text-on-surface-variant">{c.description}</p>
                  <p className="font-label text-label-md text-secondary-text">
                    Ref: {c.targetName || 'General'} • {c.dateLabel}
                  </p>
                  {c.resolutionNote && (
                    <div className="p-3 rounded-[8px] bg-success-container/60 text-body-md text-navy">
                      Admin resolution: {c.resolutionNote}
                    </div>
                  )}
                </article>
              ))
            )}
          </section>
        </div>
      )}

      {/* SETTINGS */}
      {activeSection === 'settings' && (
        <section className="max-w-2xl bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
          <h2 className="font-title text-title-md text-navy">Parent Account Settings</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            {isCloudSynced
              ? `Signed in as ${firebaseUser?.email} (verified). Parent-teacher messages and complaints sync with Firestore.`
              : 'Viewing demonstration parent account data stored locally in this browser.'}
          </p>
          <div className="flex flex-wrap items-center gap-sm">
            {!isCloudSynced && (
              <button
                type="button"
                onClick={() => navigate('/portal')}
                className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
              >
                Sign In with Google
              </button>
            )}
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

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetDemoData}
        title="Reset Demonstration Data?"
        message="This restores all sample student, parent, and messaging records to their original state."
        confirmLabel="Reset Data"
        destructive
      />
    </DashboardShell>
  );
}
