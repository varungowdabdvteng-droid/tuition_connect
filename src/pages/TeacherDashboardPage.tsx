import React, { useEffect, useMemo, useState } from 'react';
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell';
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  Icon,
  Modal,
  ProgressBar,
  StatusBadge,
  toneForStatus,
} from '../components/UI';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { STITCH_IMAGES } from '../data/demoData';
import type {
  Advertisement,
  Assignment,
  AttendanceStatus,
  Booking,
  EducationBoard,
  HomeworkStatus,
  McqQuestion,
  StudyMaterial,
  TeachingMode,
} from '../types';
import { formatRupees, isSafeHttpUrl, makeSafeDocId } from '../utils/validation';

const PARENT_THREADS = [
  {
    threadId: 'thread-anil-ramesh',
    parentId: 'demo-parent-ramesh',
    parentName: 'Mr. Ramesh Kumar',
    studentName: 'Rahul Kumar',
    className: 'Class 10 • CBSE',
  },
];

export const TeacherDashboardPage: React.FC = () => {
  const { navigate, query } = useRouter();
  const {
    profile,
    firebaseUser,
    isCloudSynced,
    teachers,
    advertisements,
    bookings,
    enrolledStudents,
    schedule,
    courses,
    materials,
    assignments,
    tests,
    testAttempts,
    attendance,
    progressUpdates,
    messages,
    reviews,
    notifications,
    taxonomy,
    updateBookingStatus,
    createAdvertisement,
    updateAdvertisement,
    deleteAdvertisement,
    scheduleLiveClass,
    markAttendance,
    createAssignment,
    evaluateAssignment,
    createTest,
    addStudyMaterial,
    createCourse,
    addCourseLesson,
    addProgressUpdate,
    sendMessage,
    markThreadRead,
    markNotificationRead,
    markAllNotificationsRead,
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
    navigate(id === 'dashboard' ? '/teacher' : `/teacher?section=${id}`);
  };

  // Current teacher record (own cloud profile if registered as teacher, else demo Anil Kumar)
  const currentTeacher = useMemo(() => {
    if (firebaseUser?.uid) {
      const owned = teachers.find((t) => t.ownerId === firebaseUser.uid);
      if (owned) return owned;
    }
    return teachers.find((t) => t.id === 't-anil') || teachers[0];
  }, [teachers, firebaseUser?.uid]);

  const hasOwnTeacherListing = Boolean(firebaseUser?.uid && currentTeacher.ownerId === firebaseUser.uid);
  const teacherName = hasOwnTeacherListing
    ? currentTeacher.name
    : profile?.role === 'teacher'
      ? profile.displayName || firebaseUser?.displayName || 'Educator'
      : 'Anil Kumar';
  const firstName = teacherName.split(' ')[0] || 'Educator';
  const avatarSrc = hasOwnTeacherListing
    ? currentTeacher.avatarUrl || firebaseUser?.photoURL || undefined
    : profile?.role === 'teacher'
      ? profile.avatarUrl || firebaseUser?.photoURL || undefined
      : STITCH_IMAGES.teacherAnil;

  // Scoped records
  const teacherIds = useMemo(() => {
    const set = new Set<string>(['t-anil', 'demo-teacher-anil']);
    if (currentTeacher) {
      set.add(currentTeacher.id);
      set.add(currentTeacher.ownerId);
    }
    if (firebaseUser?.uid) set.add(firebaseUser.uid);
    return set;
  }, [currentTeacher, firebaseUser?.uid]);

  const teacherBookings = useMemo(
    () =>
      bookings.filter(
        (b) => teacherIds.has(b.teacherId) || teacherIds.has(b.teacherOwnerId),
      ),
    [bookings, teacherIds],
  );
  const demoRequests = useMemo(
    () => teacherBookings.filter((b) => b.type === 'demo'),
    [teacherBookings],
  );
  const pendingDemoRequests = useMemo(
    () => demoRequests.filter((b) => b.status === 'Pending'),
    [demoRequests],
  );
  const tuitionBookings = useMemo(
    () => teacherBookings.filter((b) => b.type === 'tuition'),
    [teacherBookings],
  );
  const pendingAllCount = useMemo(
    () => teacherBookings.filter((b) => b.status === 'Pending').length,
    [teacherBookings],
  );

  const teacherAds = useMemo(
    () =>
      advertisements.filter(
        (a) => teacherIds.has(a.teacherId) || teacherIds.has(a.ownerId),
      ),
    [advertisements, teacherIds],
  );

  const teacherSchedule = useMemo(
    () => schedule.filter((s) => s.teacherId === currentTeacher.id || s.teacherName === 'Anil Kumar'),
    [schedule, currentTeacher.id],
  );

  const teacherCourses = useMemo(
    () => courses.filter((c) => c.teacherId === currentTeacher.id || c.teacherName === 'Anil Kumar'),
    [courses, currentTeacher.id],
  );

  const teacherReviews = useMemo(
    () => reviews.filter((r) => r.teacherId === currentTeacher.id || r.teacherName === 'Anil Kumar'),
    [reviews, currentTeacher.id],
  );

  const teacherNotifications = useMemo(
    () => notifications.filter((n) => n.role === 'teacher'),
    [notifications],
  );
  const unreadNotifs = useMemo(
    () => teacherNotifications.filter((n) => !n.read).length,
    [teacherNotifications],
  );

  // Local profile editing state (verification status is never editable here)
  const [profileDraft, setProfileDraft] = useState({
    qualification: currentTeacher.qualification,
    city: currentTeacher.city,
    monthlyFee: String(currentTeacher.monthlyFee),
    availability: currentTeacher.availability,
    bio: currentTeacher.bio,
    teachingDescription: currentTeacher.teachingDescription,
  });
  const [extraDocName, setExtraDocName] = useState('');
  const [uploadedDocs, setUploadedDocs] = useState(currentTeacher.documents);

  // Advertisement state
  const [adFilter, setAdFilter] = useState('All');
  const [deleteAdTarget, setDeleteAdTarget] = useState<Advertisement | null>(null);
  const [editAdTarget, setEditAdTarget] = useState<Advertisement | null>(null);
  const [adForm, setAdForm] = useState({
    title: '',
    description: '',
    className: 'Class 10',
    board: 'CBSE',
    subject: 'Mathematics',
    mode: 'Live Online' as TeachingMode,
    city: 'Shivamogga',
    monthlyFee: '2000',
    availability: 'Mon, Wed, Fri • 5:00 PM – 6:30 PM',
    maxStudents: '10',
    experienceYears: String(currentTeacher.experienceYears || 8),
  });

  // Booking decline confirm
  const [declineTarget, setDeclineTarget] = useState<Booking | null>(null);

  // Schedule form
  const [schedForm, setSchedForm] = useState({
    subject: 'Mathematics',
    studentName: 'Rahul Kumar',
    className: 'Class 10',
    dateLabel: 'Friday',
    timeLabel: '5:00 PM',
    meetingLink: 'https://meet.google.com/',
    topic: '',
  });

  // Attendance state
  const [attDate, setAttDate] = useState('2026-12-17');
  const [attSubject, setAttSubject] = useState('Mathematics');
  const [attStatusMap, setAttStatusMap] = useState<Record<string, AttendanceStatus>>({
    'demo-student-rahul': 'Present',
    'demo-student-ananya': 'Present',
    'demo-student-karthik': 'Present',
  });

  // Assignment create + evaluate
  const [asgForm, setAsgForm] = useState({
    title: '',
    subject: 'Mathematics',
    className: 'Class 10',
    description: '',
    dueDate: 'Monday, 6:00 PM',
    maxMarks: '20',
  });
  const [evalTarget, setEvalTarget] = useState<Assignment | null>(null);
  const [evalMarks, setEvalMarks] = useState('18');
  const [evalFeedback, setEvalFeedback] = useState('');

  // MCQ test builder
  const [testForm, setTestForm] = useState({
    title: '',
    subject: 'Mathematics',
    className: 'Class 10',
    timeLimitMinutes: '15',
  });
  const [questions, setQuestions] = useState<McqQuestion[]>([
    { id: makeSafeDocId('q'), prompt: '', options: ['', '', '', ''], correctIndex: 0 },
  ]);

  // Material form
  const [matForm, setMatForm] = useState({
    title: '',
    subject: 'Mathematics',
    className: 'Class 10',
    category: 'PDF Notes' as StudyMaterial['category'],
    fileName: '',
  });

  // Course form + add lesson
  const [courseForm, setCourseForm] = useState({
    title: '',
    subject: 'Mathematics',
    className: 'Class 10',
    board: 'CBSE' as EducationBoard,
    mode: 'Recorded Course' as TeachingMode,
  });
  const [lessonModalCourseId, setLessonModalCourseId] = useState<string | null>(null);
  const [lessonForm, setLessonForm] = useState({ title: '', duration: '40 min', videoRef: 'https://example.com/lesson' });

  // Student progress update form
  const [progressForm, setProgressForm] = useState({
    studentId: 'demo-student-rahul',
    subject: 'Mathematics',
    topicCovered: '',
    lessonsCompleted: '15',
    totalLessons: '18',
    homeworkStatus: 'Completed' as HomeworkStatus,
    testMarks: '88',
    attendancePct: '95',
    feedback: '',
    suggestions: '',
  });
  const [previewProgress, setPreviewProgress] = useState(false);

  // Parent chat
  const [activeThreadId, setActiveThreadId] = useState(PARENT_THREADS[0].threadId);
  const [chatInput, setChatInput] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (activeSection === 'parent-chat') {
      markThreadRead(activeThreadId);
    }
  }, [activeSection, activeThreadId, markThreadRead]);

  const handleSaveAd = async (status: 'Draft' | 'Pending Approval') => {
    if (adForm.title.trim().length < 4 || adForm.description.trim().length < 10) {
      toast('warning', 'Complete advertisement fields', 'Provide a title (4+ chars) and description (10+ chars).');
      return;
    }
    const fee = Math.max(0, Number(adForm.monthlyFee) || 0);
    if (editAdTarget) {
      await updateAdvertisement(editAdTarget.id, {
        title: adForm.title.trim(),
        description: adForm.description.trim(),
        className: adForm.className,
        board: adForm.board,
        subject: adForm.subject,
        mode: adForm.mode,
        city: adForm.city.trim() || 'Shivamogga',
        monthlyFee: fee,
        availability: adForm.availability.trim(),
        maxStudents: Math.max(1, Number(adForm.maxStudents) || 1),
        status,
      });
      setEditAdTarget(null);
      toast('success', 'Advertisement updated');
    } else {
      await createAdvertisement({
        title: adForm.title.trim(),
        description: adForm.description.trim(),
        className: adForm.className,
        board: adForm.board,
        subject: adForm.subject,
        mode: adForm.mode,
        city: adForm.city.trim() || 'Shivamogga',
        monthlyFee: fee,
        availability: adForm.availability.trim(),
        maxStudents: Math.max(1, Number(adForm.maxStudents) || 1),
        experienceYears: Math.max(0, Number(adForm.experienceYears) || 0),
        status,
      });
    }
    setAdForm({
      title: '',
      description: '',
      className: 'Class 10',
      board: 'CBSE',
      subject: 'Mathematics',
      mode: 'Live Online',
      city: 'Shivamogga',
      monthlyFee: '2000',
      availability: 'Mon, Wed, Fri • 5:00 PM – 6:30 PM',
      maxStudents: '10',
      experienceYears: String(currentTeacher.experienceYears || 8),
    });
    selectSection('advertisements');
  };

  const handleScheduleLive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedForm.topic.trim()) {
      toast('warning', 'Topic required', 'Please enter the class topic.');
      return;
    }
    if (!isSafeHttpUrl(schedForm.meetingLink)) {
      toast('warning', 'Invalid meeting link', 'Enter a valid https:// external meeting link (e.g., Google Meet or Zoom).');
      return;
    }
    scheduleLiveClass({
      subject: schedForm.subject,
      studentName: schedForm.studentName,
      className: schedForm.className,
      dateLabel: schedForm.dateLabel.trim() || 'Upcoming',
      timeLabel: schedForm.timeLabel.trim() || '5:00 PM',
      meetingLink: schedForm.meetingLink.trim(),
      topic: schedForm.topic.trim(),
    });
    setSchedForm({ ...schedForm, topic: '' });
  };

  const handleCreateAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgForm.title.trim() || !asgForm.description.trim()) {
      toast('warning', 'Incomplete assignment', 'Enter a title and instructions.');
      return;
    }
    createAssignment({
      title: asgForm.title.trim(),
      subject: asgForm.subject,
      className: asgForm.className,
      description: asgForm.description.trim(),
      dueDate: asgForm.dueDate.trim() || 'Next Week',
      maxMarks: Math.max(1, Number(asgForm.maxMarks) || 20),
    });
    setAsgForm({ ...asgForm, title: '', description: '' });
  };

  const handleEvaluateAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalTarget) return;
    const marks = Math.max(0, Math.min(evalTarget.maxMarks, Number(evalMarks) || 0));
    evaluateAssignment(evalTarget.id, marks, evalFeedback.trim() || 'Good effort.');
    setEvalTarget(null);
    setEvalFeedback('');
  };

  const handleCreateTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testForm.title.trim()) {
      toast('warning', 'Test title required', 'Enter a title for the MCQ test.');
      return;
    }
    const valid = questions.filter((q) => q.prompt.trim() && q.options.every((o) => o.trim()));
    if (!valid.length) {
      toast('warning', 'Add at least one complete question', 'Fill out the question prompt and all 4 options.');
      return;
    }
    createTest({
      title: testForm.title.trim(),
      subject: testForm.subject,
      className: testForm.className,
      timeLimitMinutes: Math.max(5, Number(testForm.timeLimitMinutes) || 15),
      questions: valid,
    });
    setTestForm({ ...testForm, title: '' });
    setQuestions([{ id: makeSafeDocId('q'), prompt: '', options: ['', '', '', ''], correctIndex: 0 }]);
  };

  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matForm.title.trim()) {
      toast('warning', 'Title required', 'Enter a title for the study material.');
      return;
    }
    addStudyMaterial({
      title: matForm.title.trim(),
      subject: matForm.subject,
      className: matForm.className,
      category: matForm.category,
      fileName: matForm.fileName.trim() || `${matForm.title.trim().replace(/\s+/g, '_')}.pdf`,
      sizeLabel: '1.1 MB',
    });
    setMatForm({ ...matForm, title: '', fileName: '' });
  };

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseForm.title.trim()) {
      toast('warning', 'Course title required', 'Enter a title for your course.');
      return;
    }
    createCourse({
      title: courseForm.title.trim(),
      subject: courseForm.subject,
      className: courseForm.className,
      board: courseForm.board,
      mode: courseForm.mode,
    });
    setCourseForm({ ...courseForm, title: '' });
  };

  const handleAddLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonModalCourseId || !lessonForm.title.trim()) return;
    if (lessonForm.videoRef.trim() && !isSafeHttpUrl(lessonForm.videoRef.trim())) {
      toast('warning', 'Invalid URL', 'Provide a valid https:// link for the recorded lesson.');
      return;
    }
    addCourseLesson(
      lessonModalCourseId,
      lessonForm.title.trim(),
      lessonForm.duration.trim() || '40 min',
      lessonForm.videoRef.trim(),
    );
    setLessonModalCourseId(null);
    setLessonForm({ title: '', duration: '40 min', videoRef: 'https://example.com/lesson' });
  };

  const handlePublishProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = enrolledStudents.find((s) => s.id === progressForm.studentId) || enrolledStudents[0];
    if (!progressForm.topicCovered.trim()) {
      toast('warning', 'Topic covered required', 'Enter the chapter or topic covered.');
      return;
    }
    await addProgressUpdate({
      studentId: stu.id,
      studentName: stu.name,
      subject: progressForm.subject,
      topicCovered: progressForm.topicCovered.trim(),
      lessonsCompleted: Math.max(0, Number(progressForm.lessonsCompleted) || 0),
      totalLessons: Math.max(1, Number(progressForm.totalLessons) || 1),
      homeworkStatus: progressForm.homeworkStatus,
      testMarks: Math.max(0, Math.min(100, Number(progressForm.testMarks) || 0)),
      attendancePct: Math.max(0, Math.min(100, Number(progressForm.attendancePct) || 0)),
      feedback: progressForm.feedback.trim() || 'Steady progress.',
      suggestions: progressForm.suggestions.trim(),
    });
    setProgressForm({ ...progressForm, topicCovered: '', feedback: '', suggestions: '' });
    setPreviewProgress(false);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const thread = PARENT_THREADS.find((t) => t.threadId === activeThreadId) || PARENT_THREADS[0];
    if (!chatInput.trim()) return;
    const body = chatInput.trim();
    setChatInput('');
    await sendMessage(thread.threadId, thread.parentId, thread.parentName, 'teacher', body);
  };

  const navItems: SidebarNavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'profile', label: 'My Profile', icon: 'person' },
    {
      id: 'verification',
      label: 'Verification',
      icon: 'verified_user',
      badge: currentTeacher.verificationStatus === 'Verified' ? 'Verified' : 'Pending',
      badgeTone: currentTeacher.verificationStatus === 'Verified' ? 'success' : 'warning',
    },
    { id: 'advertisements', label: 'My Advertisements', icon: 'campaign' },
    { id: 'create-ad', label: 'Create Advertisement', icon: 'add_box' },
    {
      id: 'demo-requests',
      label: 'Demo Requests',
      icon: 'event_available',
      badge: pendingDemoRequests.length || undefined,
      badgeTone: 'primary',
    },
    { id: 'bookings', label: 'Booking Requests', icon: 'book_online' },
    { id: 'students', label: 'My Students', icon: 'groups' },
    { id: 'schedule', label: 'Class Schedule', icon: 'calendar_month' },
    { id: 'attendance', label: 'Attendance', icon: 'fact_check' },
    { id: 'assignments', label: 'Assignments', icon: 'assignment' },
    { id: 'tests', label: 'Tests & Results', icon: 'quiz' },
    { id: 'materials', label: 'Study Materials', icon: 'upload_file' },
    { id: 'courses', label: 'Courses', icon: 'menu_book' },
    { id: 'progress', label: 'Student Progress', icon: 'trending_up' },
    { id: 'parent-chat', label: 'Parent Communication', icon: 'chat' },
    { id: 'reviews', label: 'Reviews', icon: 'star' },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: 'notifications',
      badge: unreadNotifs || undefined,
      badgeTone: 'primary',
    },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  const activeThread = PARENT_THREADS.find((t) => t.threadId === activeThreadId) || PARENT_THREADS[0];
  const threadMessages = useMemo(
    () => messages.filter((m) => m.threadId === activeThread.threadId),
    [messages, activeThread.threadId],
  );

  const filteredAds = useMemo(() => {
    if (adFilter === 'All') return teacherAds;
    return teacherAds.filter((a) => a.status === adFilter);
  }, [teacherAds, adFilter]);

  const activeStudentsDisplay = 18 + Math.max(0, enrolledStudents.length - 3);
  const totalBookingsDisplay = 24 + (teacherBookings.length - 4);
  const selectedProgressStudent =
    enrolledStudents.find((s) => s.id === progressForm.studentId) || enrolledStudents[0];

  return (
    <DashboardShell
      ariaLabel="Teacher sidebar"
      items={navItems}
      activeId={activeSection}
      onSelect={selectSection}
      onLogout={async () => {
        await signOutUser();
        navigate('/teacher-portal');
      }}
      headerLeft={<h1 className="font-headline text-headline-sm text-navy truncate">Teacher Dashboard</h1>}
      headerRight={
        <>
          <StatusBadge
            label={
              currentTeacher.verificationStatus === 'Verified'
                ? 'Verified Educator'
                : 'Verification Pending'
            }
            {...toneForStatus(
              currentTeacher.verificationStatus === 'Verified'
                ? 'Verified'
                : 'Verification Pending',
            )}
          />
          <div className="flex items-center gap-2.5 pl-2 border-l border-outline">
            <Avatar src={avatarSrc} name={teacherName} size="sm" />
            <div className="hidden md:block">
              <p className="font-label text-label-lg text-navy leading-tight">{teacherName}</p>
              <p className="font-label text-label-md text-secondary-text">
                {currentTeacher.subjects[0] || 'Mathematics'} • {currentTeacher.city}
              </p>
            </div>
          </div>
        </>
      }
    >
      {/* OVERVIEW */}
      {activeSection === 'dashboard' && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
            <div>
              <h2 className="font-headline text-headline-md text-navy">Welcome back, {firstName}!</h2>
              <p className="font-body text-body-md text-secondary-text">
                Manage your tuition advertisements, demo requests, and student progress.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditAdTarget(null);
                selectSection('create-ad');
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg self-start sm:self-auto"
            >
              <Icon name="add" className="text-[18px]" />
              <span>Create Advertisement</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-md">
            <article className="bg-surface border border-outline rounded-md p-lg">
              <p className="font-label text-label-md text-secondary-text">Active Students</p>
              <p className="font-headline text-headline-md text-navy tabular-nums mt-1">
                {activeStudentsDisplay}
              </p>
            </article>
            <article className="bg-surface border border-outline rounded-md p-lg">
              <p className="font-label text-label-md text-secondary-text">Total Bookings</p>
              <p className="font-headline text-headline-md text-navy tabular-nums mt-1">
                {totalBookingsDisplay}
              </p>
            </article>
            <article className="bg-surface border border-outline rounded-md p-lg">
              <p className="font-label text-label-md text-secondary-text">Pending Requests</p>
              <p className="font-headline text-headline-md text-warning tabular-nums mt-1">
                {pendingAllCount}
              </p>
            </article>
            <article className="bg-surface border border-outline rounded-md p-lg">
              <p className="font-label text-label-md text-secondary-text">Classes This Week</p>
              <p className="font-headline text-headline-md text-primary tabular-nums mt-1">
                {14 + Math.max(0, teacherSchedule.length - 2)}
              </p>
            </article>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
            <section className="lg:col-span-6 bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <h3 className="font-title text-title-md text-navy">Pending Demo Requests</h3>
                <button
                  type="button"
                  onClick={() => selectSection('demo-requests')}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  View All
                </button>
              </div>
              {pendingDemoRequests.length === 0 ? (
                <p className="font-body text-body-md text-secondary-text py-4">
                  No pending demo requests right now.
                </p>
              ) : (
                <div className="divide-y divide-outline">
                  {pendingDemoRequests.slice(0, 4).map((req) => (
                    <div
                      key={req.id}
                      className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-sm"
                    >
                      <div>
                        <p className="font-title text-title-md text-navy">
                          {req.studentName} • {req.className} ({req.board})
                        </p>
                        <p className="font-body text-body-md text-secondary-text tabular-nums">
                          {req.subject} • {req.mode} • {req.preferredDate}, {req.timeSlot}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void updateBookingStatus(req.id, 'Accepted')}
                          className="px-3 py-1.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeclineTarget(req)}
                          className="px-3 py-1.5 rounded-[8px] border border-outline-strong text-on-surface-variant hover:bg-surface-variant font-label text-label-md"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="lg:col-span-6 bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <h3 className="font-title text-title-md text-navy">My Advertisements</h3>
                <button
                  type="button"
                  onClick={() => selectSection('advertisements')}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  Manage
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline text-secondary-text">
                      <th className="py-2 pr-3 font-label text-label-md">Title</th>
                      <th className="py-2 pr-3 font-label text-label-md">Fees</th>
                      <th className="py-2 font-label text-label-md">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {teacherAds.slice(0, 4).map((ad) => (
                      <tr key={ad.id}>
                        <td className="py-3 pr-3 font-medium text-navy">{ad.title}</td>
                        <td className="py-3 pr-3 text-on-surface-variant tabular-nums whitespace-nowrap">
                          {formatRupees(ad.monthlyFee)}/mo
                        </td>
                        <td className="py-3">
                          <StatusBadge label={ad.status} {...toneForStatus(ad.status)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-title text-title-md text-navy">Enrolled Students &amp; Progress</h3>
              <span className="font-label text-label-md text-secondary-text">
                Quick Attendance &amp; Progress Update
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline text-secondary-text">
                    <th className="py-2 pr-4 font-label text-label-md">Student Name</th>
                    <th className="py-2 pr-4 font-label text-label-md">Class &amp; Board</th>
                    <th className="py-2 pr-4 font-label text-label-md">Attendance</th>
                    <th className="py-2 pr-4 font-label text-label-md">Progress</th>
                    <th className="py-2 font-label text-label-md text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {enrolledStudents.map((stu) => (
                    <tr key={stu.id}>
                      <td className="py-3 pr-4 font-medium text-navy">{stu.name}</td>
                      <td className="py-3 pr-4 text-on-surface-variant">
                        {stu.className} • {stu.board}
                      </td>
                      <td className="py-3 pr-4 text-success tabular-nums">{stu.attendancePct}%</td>
                      <td className="py-3 pr-4 text-navy tabular-nums">{stu.progressPct}%</td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setProgressForm((prev) => ({ ...prev, studentId: stu.id }));
                            selectSection('progress');
                          }}
                          className="px-3 py-1.5 rounded-[8px] border border-outline-strong text-primary hover:bg-primary-container font-label text-label-md"
                        >
                          Update Progress
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* MY PROFILE */}
      {activeSection === 'profile' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            toast('success', 'Teacher profile updated', 'Your public bio and schedule preferences were saved.');
          }}
          className="max-w-3xl bg-surface border border-outline rounded-md p-lg flex flex-col gap-md"
        >
          <div className="flex items-center justify-between gap-md pb-md border-b border-outline">
            <div className="flex items-center gap-3">
              <Avatar src={avatarSrc} name={teacherName} size="lg" />
              <div>
                <h2 className="font-title text-title-md text-navy">{teacherName}</h2>
                <p className="font-label text-label-md text-secondary-text">
                  Verification badges can only be assigned by platform administrators.
                </p>
              </div>
            </div>
            <StatusBadge
              label={currentTeacher.verificationStatus}
              {...toneForStatus(currentTeacher.verificationStatus)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Qualification</span>
              <input
                type="text"
                value={profileDraft.qualification}
                onChange={(e) => setProfileDraft({ ...profileDraft, qualification: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">City</span>
              <input
                type="text"
                value={profileDraft.city}
                onChange={(e) => setProfileDraft({ ...profileDraft, city: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Monthly Fee (₹)</span>
              <input
                type="number"
                min={0}
                value={profileDraft.monthlyFee}
                onChange={(e) => setProfileDraft({ ...profileDraft, monthlyFee: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Availability</span>
              <input
                type="text"
                value={profileDraft.availability}
                onChange={(e) => setProfileDraft({ ...profileDraft, availability: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Short Bio</span>
            <textarea
              rows={3}
              value={profileDraft.bio}
              onChange={(e) => setProfileDraft({ ...profileDraft, bio: e.target.value })}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Teaching Methodology</span>
            <textarea
              rows={4}
              value={profileDraft.teachingDescription}
              onChange={(e) =>
                setProfileDraft({ ...profileDraft, teachingDescription: e.target.value })
              }
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
            />
          </label>
          <div>
            <button
              type="submit"
              className="px-5 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
            >
              Save Changes
            </button>
          </div>
        </form>
      )}

      {/* VERIFICATION */}
      {activeSection === 'verification' && (
        <section className="max-w-3xl flex flex-col gap-md">
          <div className="bg-surface border border-outline rounded-md p-lg flex items-start justify-between gap-md">
            <div>
              <h2 className="font-title text-title-md text-navy">Educator Verification Status</h2>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                {currentTeacher.verificationStatus === 'Verified'
                  ? 'Your qualification and identity documents have been approved by a TuitionConnect administrator.'
                  : 'Your application is queued for manual administrator review. Verified badges display only after approval.'}
              </p>
              {currentTeacher.adminNotes && (
                <p className="font-label text-label-md text-warning mt-2">
                  Admin note: {currentTeacher.adminNotes}
                </p>
              )}
            </div>
            <StatusBadge
              label={currentTeacher.verificationStatus}
              {...toneForStatus(currentTeacher.verificationStatus)}
            />
          </div>

          <div className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
            <h3 className="font-title text-title-md text-navy">Submitted Documents</h3>
            <ul className="divide-y divide-outline">
              {uploadedDocs.map((docItem, idx) => (
                <li key={idx} className="py-3 flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-3">
                    <Icon name="picture_as_pdf" className="text-primary text-[22px]" />
                    <div>
                      <p className="font-mono text-mono-sm text-navy">{docItem.name}</p>
                      <p className="font-label text-label-md text-secondary-text">{docItem.type}</p>
                    </div>
                  </div>
                  <StatusBadge
                    label={docItem.verified ? 'Verified' : 'Pending'}
                    {...toneForStatus(docItem.verified ? 'Verified' : 'Pending')}
                  />
                </li>
              ))}
            </ul>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!extraDocName.trim()) return;
                setUploadedDocs((prev) => [
                  ...prev,
                  { name: extraDocName.trim(), type: 'Additional Credential', verified: false },
                ]);
                setExtraDocName('');
                toast('success', 'Document reference uploaded', 'Queued for administrator verification.');
              }}
              className="flex flex-col sm:flex-row gap-sm pt-2"
            >
              <input
                type="file"
                onChange={(e) => setExtraDocName(e.target.files?.[0]?.name || '')}
                className="flex-1 text-body-md text-on-surface-variant"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-[8px] border border-outline-strong text-navy hover:bg-surface-variant font-label text-label-md"
              >
                Upload Reference
              </button>
            </form>
          </div>
        </section>
      )}

      {/* MY ADVERTISEMENTS */}
      {activeSection === 'advertisements' && (
        <section className="flex flex-col gap-md">
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <div className="flex flex-wrap gap-2">
              {['All', 'Draft', 'Pending Approval', 'Approved', 'Rejected', 'Suspended'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setAdFilter(st)}
                  className={`px-3 py-1.5 rounded-[8px] border font-label text-label-md ${
                    adFilter === st
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface text-on-surface-variant border-outline hover:bg-surface-variant'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setEditAdTarget(null);
                selectSection('create-ad');
              }}
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
            >
              New Advertisement
            </button>
          </div>

          {filteredAds.length === 0 ? (
            <EmptyState
              icon="campaign"
              title="No advertisements in this state"
              description="Create a tuition listing to advertise your batches after administrator approval."
              actionLabel="Create Advertisement"
              onAction={() => selectSection('create-ad')}
            />
          ) : (
            <div className="flex flex-col gap-md">
              {filteredAds.map((ad) => (
                <article
                  key={ad.id}
                  className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-sm">
                    <div>
                      <h3 className="font-title text-title-md text-navy">{ad.title}</h3>
                      <p className="font-label text-label-md text-secondary-text">
                        {ad.className} • {ad.board} • {ad.subject} • {ad.mode} • {ad.city}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-label text-label-lg text-navy tabular-nums">
                        {formatRupees(ad.monthlyFee)}/mo
                      </span>
                      <StatusBadge label={ad.status} {...toneForStatus(ad.status)} />
                    </div>
                  </div>
                  <p className="font-body text-body-md text-on-surface-variant">{ad.description}</p>
                  <p className="font-label text-label-md text-secondary-text tabular-nums">
                    Schedule: {ad.availability} • Max batch: {ad.maxStudents} • Created {ad.createdAtLabel}
                  </p>
                  {ad.adminNote && (
                    <div className="p-2.5 rounded-[8px] bg-surface-variant text-body-md text-navy">
                      Admin note: {ad.adminNote}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditAdTarget(ad);
                        setAdForm({
                          title: ad.title,
                          description: ad.description,
                          className: ad.className,
                          board: ad.board,
                          subject: ad.subject,
                          mode: ad.mode,
                          city: ad.city,
                          monthlyFee: String(ad.monthlyFee),
                          availability: ad.availability,
                          maxStudents: String(ad.maxStudents),
                          experienceYears: String(ad.experienceYears),
                        });
                        selectSection('create-ad');
                      }}
                      className="px-3 py-1.5 rounded-[8px] border border-outline-strong text-navy hover:bg-surface-variant font-label text-label-md"
                    >
                      Edit
                    </button>
                    {ad.status === 'Draft' && (
                      <button
                        type="button"
                        onClick={() => void updateAdvertisement(ad.id, { status: 'Pending Approval' })}
                        className="px-3 py-1.5 rounded-[8px] bg-primary text-on-primary font-label text-label-md"
                      >
                        Submit for Approval
                      </button>
                    )}
                    {ad.status === 'Approved' && (
                      <button
                        type="button"
                        onClick={() => void updateAdvertisement(ad.id, { status: 'Draft' })}
                        className="px-3 py-1.5 rounded-[8px] border border-outline-strong text-navy font-label text-label-md"
                      >
                        Pause Listing
                      </button>
                    )}
                    {ad.status === 'Rejected' && (
                      <button
                        type="button"
                        onClick={() => void updateAdvertisement(ad.id, { status: 'Pending Approval' })}
                        className="px-3 py-1.5 rounded-[8px] bg-primary text-on-primary font-label text-label-md"
                      >
                        Resubmit
                      </button>
                    )}
                    {(ad.status === 'Draft' || ad.status === 'Rejected') && (
                      <button
                        type="button"
                        onClick={() => setDeleteAdTarget(ad)}
                        className="px-3 py-1.5 rounded-[8px] border border-error text-error hover:bg-error-container font-label text-label-md"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* CREATE / EDIT ADVERTISEMENT */}
      {activeSection === 'create-ad' && (
        <div className="max-w-3xl bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
          <div>
            <h2 className="font-title text-title-md text-navy">
              {editAdTarget ? 'Edit Tuition Advertisement' : 'Create Tuition Advertisement'}
            </h2>
            <p className="font-body text-body-md text-secondary-text">
              New listings go live in the public marketplace only after administrator approval.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-label-md text-navy">Advertisement Title</span>
              <input
                type="text"
                maxLength={140}
                value={adForm.title}
                onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                placeholder="e.g., Class 10 CBSE Mathematics Board Revision"
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Class</span>
              <select
                value={adForm.className}
                onChange={(e) => setAdForm({ ...adForm, className: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              >
                {taxonomy.classes.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Board</span>
              <select
                value={adForm.board}
                onChange={(e) => setAdForm({ ...adForm, board: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              >
                {taxonomy.boards.map((b) => <option key={b}>{b}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Subject</span>
              <select
                value={adForm.subject}
                onChange={(e) => setAdForm({ ...adForm, subject: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              >
                {taxonomy.subjects.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Teaching Mode</span>
              <select
                value={adForm.mode}
                onChange={(e) => setAdForm({ ...adForm, mode: e.target.value as TeachingMode })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              >
                <option>Live Online</option>
                <option>Home Tuition</option>
                <option>Tuition Centre</option>
                <option>Recorded Course</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">City (No private address)</span>
              <input
                type="text"
                maxLength={80}
                value={adForm.city}
                onChange={(e) => setAdForm({ ...adForm, city: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Monthly Fee (₹)</span>
              <input
                type="number"
                min={0}
                value={adForm.monthlyFee}
                onChange={(e) => setAdForm({ ...adForm, monthlyFee: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Availability / Batch Timings</span>
              <input
                type="text"
                maxLength={120}
                value={adForm.availability}
                onChange={(e) => setAdForm({ ...adForm, availability: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Max Batch Size</span>
              <input
                type="number"
                min={1}
                max={200}
                value={adForm.maxStudents}
                onChange={(e) => setAdForm({ ...adForm, maxStudents: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Experience (Years)</span>
              <input
                type="number"
                min={0}
                max={60}
                value={adForm.experienceYears}
                onChange={(e) => setAdForm({ ...adForm, experienceYears: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-label-md text-navy">Course / Batch Description</span>
              <textarea
                rows={4}
                maxLength={1500}
                value={adForm.description}
                onChange={(e) => setAdForm({ ...adForm, description: e.target.value })}
                placeholder="Describe syllabus coverage, assessment frequency, and study materials included..."
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-sm pt-2">
            <button
              type="button"
              onClick={() => void handleSaveAd('Draft')}
              className="px-4 py-2 rounded-[8px] border border-outline-strong text-navy hover:bg-surface-variant font-label text-label-lg"
            >
              Save as Draft
            </button>
            <button
              type="button"
              onClick={() => void handleSaveAd('Pending Approval')}
              className="px-5 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
            >
              Submit for Admin Approval
            </button>
          </div>
        </div>
      )}

      {/* DEMO REQUESTS & BOOKINGS */}
      {(activeSection === 'demo-requests' || activeSection === 'bookings') && (
        <section className="flex flex-col gap-md">
          <h2 className="font-title text-title-md text-navy">
            {activeSection === 'demo-requests' ? 'Demo Class Requests' : 'Monthly Tuition Bookings'}
          </h2>
          {(activeSection === 'demo-requests' ? demoRequests : tuitionBookings).length === 0 ? (
            <EmptyState
              icon="event_available"
              title="No requests yet"
              description="Incoming student requests will appear here with instant accept and decline actions."
            />
          ) : (
            <div className="flex flex-col gap-md">
              {(activeSection === 'demo-requests' ? demoRequests : tuitionBookings).map((bk) => (
                <article
                  key={bk.id}
                  className="bg-surface border border-outline rounded-md p-lg flex flex-col sm:flex-row sm:items-center justify-between gap-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-title text-title-md text-navy">{bk.studentName}</h3>
                      <StatusBadge label={bk.status} {...toneForStatus(bk.status)} />
                    </div>
                    <p className="font-body text-body-md text-on-surface-variant mt-0.5 tabular-nums">
                      {bk.subject} • {bk.className} ({bk.board}) • {bk.mode} • {bk.preferredDate} ({bk.timeSlot})
                    </p>
                    {bk.notes && (
                      <p className="font-label text-label-md text-secondary-text mt-1">{bk.notes}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {bk.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => void updateBookingStatus(bk.id, 'Accepted')}
                          className="px-3 py-1.5 rounded-[8px] bg-primary text-on-primary font-label text-label-md"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeclineTarget(bk)}
                          className="px-3 py-1.5 rounded-[8px] border border-error text-error font-label text-label-md"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {bk.status === 'Accepted' && (
                      <button
                        type="button"
                        onClick={() => void updateBookingStatus(bk.id, 'Confirmed')}
                        className="px-3 py-1.5 rounded-[8px] bg-success text-on-primary font-label text-label-md"
                      >
                        Mark Confirmed
                      </button>
                    )}
                    {bk.status === 'Confirmed' && (
                      <button
                        type="button"
                        onClick={() => void updateBookingStatus(bk.id, 'Completed')}
                        className="px-3 py-1.5 rounded-[8px] border border-outline-strong text-navy hover:bg-surface-variant font-label text-label-md"
                      >
                        Mark Completed
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* MY STUDENTS */}
      {activeSection === 'students' && (
        <section className="bg-surface border border-outline rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                  <th className="px-4 py-3 font-label text-label-md">Student</th>
                  <th className="px-4 py-3 font-label text-label-md">Class &amp; Board</th>
                  <th className="px-4 py-3 font-label text-label-md">Parent</th>
                  <th className="px-4 py-3 font-label text-label-md">Attendance</th>
                  <th className="px-4 py-3 font-label text-label-md">Progress</th>
                  <th className="px-4 py-3 font-label text-label-md">Avg Marks</th>
                  <th className="px-4 py-3 font-label text-label-md text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {enrolledStudents.map((stu) => (
                  <tr key={stu.id}>
                    <td className="px-4 py-3 font-medium text-navy">{stu.name}</td>
                    <td className="px-4 py-3 text-on-surface-variant">
                      {stu.className} • {stu.board}
                    </td>
                    <td className="px-4 py-3 text-secondary-text">{stu.parentName}</td>
                    <td className="px-4 py-3 text-success tabular-nums">{stu.attendancePct}%</td>
                    <td className="px-4 py-3 text-navy tabular-nums">{stu.progressPct}%</td>
                    <td className="px-4 py-3 text-primary tabular-nums">{stu.avgMarks}%</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setProgressForm((prev) => ({ ...prev, studentId: stu.id }));
                          selectSection('progress');
                        }}
                        className="px-3 py-1.5 rounded-[8px] border border-outline-strong text-primary hover:bg-primary-container font-label text-label-md"
                      >
                        Update Progress
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* CLASS SCHEDULE / LIVE CLASSES */}
      {activeSection === 'schedule' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          <form
            onSubmit={handleScheduleLive}
            className="lg:col-span-5 bg-surface border border-outline rounded-md p-lg flex flex-col gap-md"
          >
            <div>
              <h2 className="font-title text-title-md text-navy">Schedule Live Class</h2>
              <p className="font-label text-label-md text-secondary-text">
                Use an external meeting link (Google Meet, Zoom, Microsoft Teams).
              </p>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Student</span>
              <select
                value={schedForm.studentName}
                onChange={(e) => setSchedForm({ ...schedForm, studentName: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              >
                {enrolledStudents.map((s) => <option key={s.id}>{s.name}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Day / Date</span>
                <input
                  type="text"
                  value={schedForm.dateLabel}
                  onChange={(e) => setSchedForm({ ...schedForm, dateLabel: e.target.value })}
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Time</span>
                <input
                  type="text"
                  value={schedForm.timeLabel}
                  onChange={(e) => setSchedForm({ ...schedForm, timeLabel: e.target.value })}
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Topic</span>
              <input
                type="text"
                required
                value={schedForm.topic}
                onChange={(e) => setSchedForm({ ...schedForm, topic: e.target.value })}
                placeholder="e.g., Quadratic Formula Practice"
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">External Meeting Link</span>
              <input
                type="url"
                required
                value={schedForm.meetingLink}
                onChange={(e) => setSchedForm({ ...schedForm, meetingLink: e.target.value })}
                placeholder="https://meet.google.com/abc-defg-hij"
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
            >
              Add to Schedule
            </button>
          </form>

          <section className="lg:col-span-7 flex flex-col gap-md">
            <h2 className="font-title text-title-md text-navy">Upcoming Sessions</h2>
            {teacherSchedule.map((sess) => (
              <article
                key={sess.id}
                className="bg-surface border border-outline rounded-md p-lg flex items-center justify-between gap-md"
              >
                <div>
                  <p className="font-label text-label-md text-primary tabular-nums">
                    {sess.dateLabel} • {sess.timeLabel}
                  </p>
                  <h3 className="font-title text-title-md text-navy">
                    {sess.studentName} — {sess.subject} ({sess.className})
                  </h3>
                  <p className="font-body text-body-md text-secondary-text">{sess.topic}</p>
                </div>
                {sess.meetingLink && isSafeHttpUrl(sess.meetingLink) ? (
                  <a
                    href={sess.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-[8px] bg-primary text-on-primary font-label text-label-md shrink-0"
                  >
                    Open Link
                  </a>
                ) : (
                  <StatusBadge label={sess.mode} {...toneForStatus(sess.mode)} />
                )}
              </article>
            ))}
          </section>
        </div>
      )}

      {/* ATTENDANCE */}
      {activeSection === 'attendance' && (
        <section className="flex flex-col gap-lg">
          <div className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
            <div className="flex flex-wrap items-end justify-between gap-md">
              <div>
                <h2 className="font-title text-title-md text-navy">Mark Daily Attendance</h2>
                <p className="font-label text-label-md text-secondary-text">
                  Updates sync immediately to the student and parent attendance calendars.
                </p>
              </div>
              <div className="flex flex-wrap gap-sm">
                <input
                  type="date"
                  value={attDate}
                  onChange={(e) => setAttDate(e.target.value)}
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                />
                <select
                  value={attSubject}
                  onChange={(e) => setAttSubject(e.target.value)}
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                >
                  {taxonomy.subjects.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="divide-y divide-outline">
              {enrolledStudents.map((stu) => (
                <div
                  key={stu.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-sm"
                >
                  <div>
                    <p className="font-medium text-navy">{stu.name}</p>
                    <p className="font-label text-label-md text-secondary-text">
                      {stu.className} • {stu.board}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={attStatusMap[stu.id] || 'Present'}
                      onChange={(e) =>
                        setAttStatusMap({
                          ...attStatusMap,
                          [stu.id]: e.target.value as AttendanceStatus,
                        })
                      }
                      className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                    >
                      <option>Present</option>
                      <option>Absent</option>
                      <option>Late</option>
                      <option>Class Cancelled</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        markAttendance(
                          stu.id,
                          stu.name,
                          stu.className,
                          attSubject,
                          attDate,
                          attStatusMap[stu.id] || 'Present',
                        )
                      }
                      className="px-3 py-1.5 rounded-[8px] bg-primary text-on-primary font-label text-label-md"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-outline rounded-md overflow-hidden">
            <div className="p-md border-b border-outline">
              <h3 className="font-title text-title-md text-navy">Recent Attendance Log</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                    <th className="px-4 py-2.5 font-label text-label-md">Date</th>
                    <th className="px-4 py-2.5 font-label text-label-md">Student</th>
                    <th className="px-4 py-2.5 font-label text-label-md">Subject</th>
                    <th className="px-4 py-2.5 font-label text-label-md">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {[...attendance].slice(-8).reverse().map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-2.5 text-navy tabular-nums">{r.date}</td>
                      <td className="px-4 py-2.5 text-on-surface-variant">{r.studentName}</td>
                      <td className="px-4 py-2.5 text-on-surface-variant">{r.subject}</td>
                      <td className="px-4 py-2.5">
                        <StatusBadge label={r.status} {...toneForStatus(r.status)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ASSIGNMENTS */}
      {activeSection === 'assignments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          <form
            onSubmit={handleCreateAssignment}
            className="lg:col-span-5 bg-surface border border-outline rounded-md p-lg flex flex-col gap-md"
          >
            <h2 className="font-title text-title-md text-navy">Create Assignment</h2>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Title</span>
              <input
                type="text"
                required
                value={asgForm.title}
                onChange={(e) => setAsgForm({ ...asgForm, title: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <div className="grid grid-cols-2 gap-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Subject</span>
                <select
                  value={asgForm.subject}
                  onChange={(e) => setAsgForm({ ...asgForm, subject: e.target.value })}
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                >
                  {taxonomy.subjects.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Max Marks</span>
                <input
                  type="number"
                  min={1}
                  value={asgForm.maxMarks}
                  onChange={(e) => setAsgForm({ ...asgForm, maxMarks: e.target.value })}
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Due Date</span>
              <input
                type="text"
                value={asgForm.dueDate}
                onChange={(e) => setAsgForm({ ...asgForm, dueDate: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Instructions</span>
              <textarea
                rows={3}
                required
                value={asgForm.description}
                onChange={(e) => setAsgForm({ ...asgForm, description: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
            >
              Publish Assignment
            </button>
          </form>

          <section className="lg:col-span-7 flex flex-col gap-md">
            <h2 className="font-title text-title-md text-navy">Assignments &amp; Submissions</h2>
            {assignments.map((asg) => (
              <article
                key={asg.id}
                className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-title text-title-md text-navy">{asg.title}</h3>
                    <p className="font-label text-label-md text-secondary-text">
                      {asg.subject} • Due: {asg.dueDate} • Max {asg.maxMarks} marks
                    </p>
                  </div>
                  <StatusBadge label={asg.status} {...toneForStatus(asg.status)} />
                </div>
                <p className="font-body text-body-md text-on-surface-variant">{asg.description}</p>
                {asg.status === 'Submitted' && (
                  <div className="flex items-center justify-between gap-sm p-3 rounded-[8px] bg-primary-container">
                    <span className="font-body text-body-md text-navy">
                      Submission: {asg.submissionFile} — {asg.submissionNote}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEvalTarget(asg);
                        setEvalMarks(String(asg.maxMarks));
                        setEvalFeedback('');
                      }}
                      className="px-3 py-1.5 rounded-[8px] bg-primary text-on-primary font-label text-label-md shrink-0"
                    >
                      Evaluate
                    </button>
                  </div>
                )}
                {asg.status === 'Evaluated' && (
                  <p className="font-label text-label-md text-success tabular-nums">
                    Graded {asg.marksObtained}/{asg.maxMarks}: {asg.teacherFeedback}
                  </p>
                )}
              </article>
            ))}
          </section>
        </div>
      )}

      {/* TESTS & RESULTS */}
      {activeSection === 'tests' && (
        <div className="flex flex-col gap-lg">
          <form
            onSubmit={handleCreateTest}
            className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md"
          >
            <h2 className="font-title text-title-md text-navy">Create Online MCQ Test</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-sm">
              <input
                type="text"
                required
                placeholder="Test Title"
                value={testForm.title}
                onChange={(e) => setTestForm({ ...testForm, title: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
              <select
                value={testForm.subject}
                onChange={(e) => setTestForm({ ...testForm, subject: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              >
                {taxonomy.subjects.map((s) => <option key={s}>{s}</option>)}
              </select>
              <input
                type="number"
                min={5}
                value={testForm.timeLimitMinutes}
                onChange={(e) => setTestForm({ ...testForm, timeLimitMinutes: e.target.value })}
                placeholder="Minutes"
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </div>

            {questions.map((q, qIdx) => (
              <div key={q.id} className="border border-outline rounded-md p-md flex flex-col gap-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-md text-navy">Question {qIdx + 1}</span>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setQuestions(questions.filter((_, i) => i !== qIdx))}
                      className="text-error font-label text-label-md hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="Enter question prompt..."
                  value={q.prompt}
                  onChange={(e) => {
                    const next = [...questions];
                    next[qIdx] = { ...q, prompt: e.target.value };
                    setQuestions(next);
                  }}
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                  {q.options.map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${q.id}`}
                        checked={q.correctIndex === oIdx}
                        onChange={() => {
                          const next = [...questions];
                          next[qIdx] = { ...q, correctIndex: oIdx };
                          setQuestions(next);
                        }}
                        aria-label={`Mark option ${oIdx + 1} correct`}
                        className="accent-primary"
                      />
                      <input
                        type="text"
                        placeholder={`Option ${oIdx + 1}`}
                        value={opt}
                        onChange={(e) => {
                          const next = [...questions];
                          const opts = [...q.options];
                          opts[oIdx] = e.target.value;
                          next[qIdx] = { ...q, options: opts };
                          setQuestions(next);
                        }}
                        className="flex-1 rounded-[8px] border border-outline-strong bg-surface text-body-md"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="flex flex-wrap gap-sm">
              <button
                type="button"
                onClick={() =>
                  setQuestions([
                    ...questions,
                    { id: makeSafeDocId('q'), prompt: '', options: ['', '', '', ''], correctIndex: 0 },
                  ])
                }
                className="px-4 py-2 rounded-[8px] border border-outline-strong text-navy font-label text-label-md"
              >
                + Add Question
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
              >
                Publish MCQ Test
              </button>
            </div>
          </form>

          <div className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
            <h3 className="font-title text-title-md text-navy">
              Published Tests ({tests.length}) &amp; Student Attempts
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline bg-surface-variant text-on-surface-variant">
                    <th className="px-4 py-2.5 font-label text-label-md">Student</th>
                    <th className="px-4 py-2.5 font-label text-label-md">Test</th>
                    <th className="px-4 py-2.5 font-label text-label-md">Date</th>
                    <th className="px-4 py-2.5 font-label text-label-md text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {testAttempts.map((att) => (
                    <tr key={att.id}>
                      <td className="px-4 py-2.5 font-medium text-navy">{att.studentName}</td>
                      <td className="px-4 py-2.5 text-on-surface-variant">{att.testTitle}</td>
                      <td className="px-4 py-2.5 text-secondary-text tabular-nums">{att.completedAt}</td>
                      <td className="px-4 py-2.5 text-right font-label text-navy tabular-nums">
                        {att.score}/{att.totalMarks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* STUDY MATERIALS */}
      {activeSection === 'materials' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          <form
            onSubmit={handleAddMaterial}
            className="lg:col-span-5 bg-surface border border-outline rounded-md p-lg flex flex-col gap-md"
          >
            <h2 className="font-title text-title-md text-navy">Upload Study Material</h2>
            <input
              type="text"
              required
              placeholder="Title (e.g., Triangles Revision Sheet)"
              value={matForm.title}
              onChange={(e) => setMatForm({ ...matForm, title: e.target.value })}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
            />
            <select
              value={matForm.category}
              onChange={(e) =>
                setMatForm({ ...matForm, category: e.target.value as StudyMaterial['category'] })
              }
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
            >
              <option>PDF Notes</option>
              <option>Worksheet</option>
              <option>Question Paper</option>
              <option>Practice Material</option>
              <option>Chapter Summary</option>
            </select>
            <input
              type="file"
              onChange={(e) => setMatForm({ ...matForm, fileName: e.target.files?.[0]?.name || '' })}
              className="text-body-md text-on-surface-variant"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
            >
              Add Material
            </button>
          </form>

          <section className="lg:col-span-7 flex flex-col gap-sm">
            {materials.map((m) => (
              <div
                key={m.id}
                className="bg-surface border border-outline rounded-md p-md flex items-center justify-between gap-md"
              >
                <div>
                  <p className="font-title text-title-md text-navy">{m.title}</p>
                  <p className="font-label text-label-md text-secondary-text">
                    {m.subject} • {m.category} • {m.fileName} ({m.sizeLabel})
                  </p>
                </div>
                <span className="font-label text-label-md text-secondary-text tabular-nums">
                  {m.uploadedAt}
                </span>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* COURSES */}
      {activeSection === 'courses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          <form
            onSubmit={handleCreateCourse}
            className="lg:col-span-5 bg-surface border border-outline rounded-md p-lg flex flex-col gap-md"
          >
            <h2 className="font-title text-title-md text-navy">Create Course</h2>
            <input
              type="text"
              required
              placeholder="Course Title"
              value={courseForm.title}
              onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
            />
            <select
              value={courseForm.subject}
              onChange={(e) => setCourseForm({ ...courseForm, subject: e.target.value })}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
            >
              {taxonomy.subjects.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select
              value={courseForm.className}
              onChange={(e) => setCourseForm({ ...courseForm, className: e.target.value })}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
            >
              {taxonomy.classes.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select
              value={courseForm.mode}
              onChange={(e) => setCourseForm({ ...courseForm, mode: e.target.value as TeachingMode })}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
            >
              <option>Recorded Course</option>
              <option>Live Online</option>
              <option>Tuition Centre</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
            >
              Submit Course
            </button>
          </form>

          <section className="lg:col-span-7 flex flex-col gap-md">
            {teacherCourses.map((c) => (
              <article
                key={c.id}
                className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-title text-title-md text-navy">{c.title}</h3>
                    <p className="font-label text-label-md text-secondary-text">
                      {c.subject} • {c.className} • {c.mode} • {c.lessons.length} lessons
                    </p>
                  </div>
                  <StatusBadge label={c.status} {...toneForStatus(c.status)} />
                </div>
                <ProgressBar value={c.progress} />
                <div>
                  <button
                    type="button"
                    onClick={() => setLessonModalCourseId(c.id)}
                    className="px-3 py-1.5 rounded-[8px] border border-outline-strong text-navy hover:bg-surface-variant font-label text-label-md"
                  >
                    + Add Recorded Lesson
                  </button>
                </div>
              </article>
            ))}
          </section>
        </div>
      )}

      {/* STUDENT PROGRESS */}
      {activeSection === 'progress' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          <form
            onSubmit={handlePublishProgress}
            className="lg:col-span-6 bg-surface border border-outline rounded-md p-lg flex flex-col gap-md"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-navy">Publish Student Progress Update</h2>
              <button
                type="button"
                onClick={() => setPreviewProgress((p) => !p)}
                className="font-label text-label-md text-primary hover:underline"
              >
                {previewProgress ? 'Hide Preview' : 'Preview Report'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Student</span>
                <select
                  value={progressForm.studentId}
                  onChange={(e) => setProgressForm({ ...progressForm, studentId: e.target.value })}
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                >
                  {enrolledStudents.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Subject</span>
                <input
                  type="text"
                  value={progressForm.subject}
                  onChange={(e) => setProgressForm({ ...progressForm, subject: e.target.value })}
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Topic Covered</span>
              <input
                type="text"
                required
                value={progressForm.topicCovered}
                onChange={(e) => setProgressForm({ ...progressForm, topicCovered: e.target.value })}
                placeholder="e.g., Heights and Distances"
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Done</span>
                <input
                  type="number"
                  min={0}
                  value={progressForm.lessonsCompleted}
                  onChange={(e) =>
                    setProgressForm({ ...progressForm, lessonsCompleted: e.target.value })
                  }
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Total</span>
                <input
                  type="number"
                  min={1}
                  value={progressForm.totalLessons}
                  onChange={(e) => setProgressForm({ ...progressForm, totalLessons: e.target.value })}
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Marks %</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={progressForm.testMarks}
                  onChange={(e) => setProgressForm({ ...progressForm, testMarks: e.target.value })}
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy">Attend %</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={progressForm.attendancePct}
                  onChange={(e) =>
                    setProgressForm({ ...progressForm, attendancePct: e.target.value })
                  }
                  className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Homework Status</span>
              <select
                value={progressForm.homeworkStatus}
                onChange={(e) =>
                  setProgressForm({ ...progressForm, homeworkStatus: e.target.value as HomeworkStatus })
                }
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              >
                <option>Completed</option>
                <option>In Progress</option>
                <option>Pending</option>
                <option>Late</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Teacher Feedback</span>
              <textarea
                rows={3}
                value={progressForm.feedback}
                onChange={(e) => setProgressForm({ ...progressForm, feedback: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy">Improvement Suggestions</span>
              <input
                type="text"
                value={progressForm.suggestions}
                onChange={(e) => setProgressForm({ ...progressForm, suggestions: e.target.value })}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              />
            </label>
            <button
              type="submit"
              className="px-5 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
            >
              Publish to Student &amp; Parent
            </button>
          </form>

          <section className="lg:col-span-6 flex flex-col gap-md">
            {previewProgress && (
              <div className="bg-primary-container border border-primary rounded-md p-lg flex flex-col gap-sm">
                <p className="font-label text-label-md text-primary">Report Preview</p>
                <h3 className="font-title text-title-md text-navy">
                  {selectedProgressStudent?.name} — {progressForm.subject} (
                  {progressForm.topicCovered || 'Topic'})
                </h3>
                <p className="font-body text-body-md text-navy tabular-nums">
                  Lessons: {progressForm.lessonsCompleted}/{progressForm.totalLessons} • Marks:{' '}
                  {progressForm.testMarks}% • Attendance: {progressForm.attendancePct}%
                </p>
                <p className="font-body text-body-md text-on-surface-variant">
                  {progressForm.feedback || 'Feedback will appear here.'}
                </p>
                {progressForm.suggestions && (
                  <p className="font-label text-label-md text-primary">
                    Next focus: {progressForm.suggestions}
                  </p>
                )}
              </div>
            )}
            <h3 className="font-title text-title-md text-navy">Recent Published Updates</h3>
            {progressUpdates.map((pu) => (
              <article key={pu.id} className="bg-surface border border-outline rounded-md p-md flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-title text-title-md text-navy">
                    {pu.studentName} • {pu.topicCovered}
                  </p>
                  <span className="font-label text-label-md text-secondary-text">{pu.dateLabel}</span>
                </div>
                <p className="font-body text-body-md text-on-surface-variant">{pu.feedback}</p>
              </article>
            ))}
          </section>
        </div>
      )}

      {/* PARENT CHAT */}
      {activeSection === 'parent-chat' && (
        <section className="bg-surface border border-outline rounded-md overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[460px]">
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-outline">
            <div className="p-md border-b border-outline">
              <h2 className="font-title text-title-md text-navy">Authorized Parents</h2>
            </div>
            {PARENT_THREADS.map((th) => (
              <button
                key={th.threadId}
                type="button"
                onClick={() => setActiveThreadId(th.threadId)}
                className={`w-full p-md text-left flex items-center gap-3 ${
                  th.threadId === activeThread.threadId ? 'bg-primary-container' : ''
                }`}
              >
                <Avatar name={th.parentName} size="sm" tone="navy" />
                <div>
                  <p className="font-label text-label-lg text-navy">{th.parentName}</p>
                  <p className="font-label text-label-md text-secondary-text">
                    Parent of {th.studentName}
                  </p>
                </div>
              </button>
            ))}
          </div>
          <div className="md:col-span-8 flex flex-col justify-between">
            <div className="p-md border-b border-outline">
              <p className="font-title text-title-md text-navy">{activeThread.parentName}</p>
              <p className="font-label text-label-md text-secondary-text">
                {activeThread.studentName} • {activeThread.className}
              </p>
            </div>
            <div className="flex-1 p-md flex flex-col gap-sm overflow-y-auto max-h-[340px]">
              {threadMessages.map((msg) => {
                const mine = msg.senderRole === 'teacher';
                return (
                  <div key={msg.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[80%] rounded-md px-4 py-2.5 text-body-md ${
                        mine ? 'bg-primary text-on-primary' : 'bg-surface-variant text-navy border border-outline'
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
            <form onSubmit={handleSendChat} className="p-md border-t border-outline flex gap-sm">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`Reply to ${activeThread.parentName}...`}
                className="flex-1 rounded-[8px] border border-outline-strong bg-background text-body-md"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
              >
                Send
              </button>
            </form>
          </div>
        </section>
      )}

      {/* REVIEWS */}
      {activeSection === 'reviews' && (
        <section className="flex flex-col gap-md">
          {teacherReviews.map((r) => (
            <article key={r.id} className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <p className="font-title text-title-md text-navy">{r.studentName}</p>
                <div className="flex items-center gap-1 text-warning">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Icon key={i} name="star" filled className="text-[16px]" />
                  ))}
                </div>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">{r.comment}</p>
              <p className="font-label text-label-md text-secondary-text">{r.dateLabel}</p>
            </article>
          ))}
        </section>
      )}

      {/* NOTIFICATIONS */}
      {activeSection === 'notifications' && (
        <section className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <p className="font-body text-body-md text-secondary-text tabular-nums">
              {unreadNotifs} unread
            </p>
            {unreadNotifs > 0 && (
              <button
                type="button"
                onClick={() => markAllNotificationsRead('teacher')}
                className="font-label text-label-md text-primary hover:underline"
              >
                Mark all as read
              </button>
            )}
          </div>
          <div className="bg-surface border border-outline rounded-md divide-y divide-outline">
            {teacherNotifications.map((n) => (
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
                  <p className="font-body text-body-md text-on-surface-variant">{n.message}</p>
                </div>
                <span className="font-label text-label-md text-secondary-text whitespace-nowrap">
                  {n.timeLabel}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* SETTINGS */}
      {activeSection === 'settings' && (
        <section className="max-w-2xl bg-surface border border-outline rounded-md p-lg flex flex-col gap-md">
          <h2 className="font-title text-title-md text-navy">Teacher Workspace Settings</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            {isCloudSynced
              ? `Signed in as ${firebaseUser?.email} (verified).`
              : 'Exploring teacher demonstration workspace stored locally in this browser.'}
          </p>
          <div className="flex flex-wrap gap-sm">
            {!isCloudSynced && (
              <button
                type="button"
                onClick={() => navigate('/teacher-portal')}
                className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
              >
                Open Teacher Login
              </button>
            )}
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2 rounded-[8px] border border-outline-strong text-navy font-label text-label-lg"
            >
              Reset Demonstration Data
            </button>
          </div>
        </section>
      )}

      {/* MODALS */}
      <ConfirmDialog
        open={Boolean(declineTarget)}
        onClose={() => setDeclineTarget(null)}
        onConfirm={() => {
          if (declineTarget) void updateBookingStatus(declineTarget.id, 'Rejected');
        }}
        title="Decline Request?"
        message={`Decline ${declineTarget?.studentName ?? ''}'s ${declineTarget?.subject ?? ''} request?`}
        confirmLabel="Decline"
        destructive
      />

      <ConfirmDialog
        open={Boolean(deleteAdTarget)}
        onClose={() => setDeleteAdTarget(null)}
        onConfirm={() => {
          if (deleteAdTarget) void deleteAdvertisement(deleteAdTarget.id);
        }}
        title="Delete Advertisement?"
        message={`Delete "${deleteAdTarget?.title ?? ''}" permanently?`}
        confirmLabel="Delete"
        destructive
      />

      <Modal
        open={Boolean(evalTarget)}
        onClose={() => setEvalTarget(null)}
        title="Evaluate Assignment"
        subtitle={evalTarget?.title}
      >
        <form onSubmit={handleEvaluateAssignment} className="flex flex-col gap-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">
              Marks Obtained (out of {evalTarget?.maxMarks})
            </span>
            <input
              type="number"
              min={0}
              max={evalTarget?.maxMarks}
              required
              value={evalMarks}
              onChange={(e) => setEvalMarks(e.target.value)}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Teacher Feedback</span>
            <textarea
              rows={3}
              required
              value={evalFeedback}
              onChange={(e) => setEvalFeedback(e.target.value)}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
            />
          </label>
          <div className="flex justify-end gap-sm">
            <button
              type="button"
              onClick={() => setEvalTarget(null)}
              className="px-4 py-2 rounded-[8px] border border-outline-strong text-navy font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
            >
              Save Evaluation
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(lessonModalCourseId)}
        onClose={() => setLessonModalCourseId(null)}
        title="Add Recorded Lesson"
      >
        <form onSubmit={handleAddLesson} className="flex flex-col gap-md">
          <input
            type="text"
            required
            placeholder="Lesson title"
            value={lessonForm.title}
            onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
            className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
          />
          <input
            type="text"
            placeholder="Duration (e.g., 45 min)"
            value={lessonForm.duration}
            onChange={(e) => setLessonForm({ ...lessonForm, duration: e.target.value })}
            className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
          />
          <input
            type="url"
            placeholder="https://example.com/lesson"
            value={lessonForm.videoRef}
            onChange={(e) => setLessonForm({ ...lessonForm, videoRef: e.target.value })}
            className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
          />
          <div className="flex justify-end gap-sm">
            <button
              type="button"
              onClick={() => setLessonModalCourseId(null)}
              className="px-4 py-2 rounded-[8px] border border-outline-strong text-navy font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
            >
              Add Lesson
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetDemoData}
        title="Reset Demonstration Data?"
        message="Restore all sample teacher advertisements, bookings, students, and progress updates?"
        confirmLabel="Reset Data"
        destructive
      />
    </DashboardShell>
  );
};

export default TeacherDashboardPage;
