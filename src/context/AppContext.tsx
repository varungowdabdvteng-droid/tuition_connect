import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  db,
  FIREBASE_PROJECT_ID,
  googleProvider,
  handleFirestoreError,
  isQuotaError,
  OperationType,
} from '../firebase';
import {
  INITIAL_ADVERTISEMENTS,
  INITIAL_ASSIGNMENTS,
  INITIAL_ATTENDANCE,
  INITIAL_AUDIT_LOGS,
  INITIAL_BOOKINGS,
  INITIAL_COMPLAINTS,
  INITIAL_COURSES,
  INITIAL_ENROLLED_STUDENTS,
  INITIAL_MATERIALS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PARENT_LINKS,
  INITIAL_PLATFORM_USERS,
  INITIAL_PROGRESS_UPDATES,
  INITIAL_REVIEWS,
  INITIAL_SCHEDULE,
  INITIAL_TAXONOMY,
  INITIAL_TEACHERS,
  INITIAL_TEST_ATTEMPTS,
  INITIAL_TESTS,
} from '../data/demoData';
import type {
  AdStatus,
  Advertisement,
  AppNotification,
  Assignment,
  AttendanceRecord,
  AttendanceStatus,
  AuditLog,
  Booking,
  BookingStatus,
  BookingType,
  Complaint,
  ComplaintStatus,
  Course,
  EducationBoard,
  EnrolledStudent,
  HomeworkStatus,
  McqQuestion,
  Message,
  OnlineTest,
  ParentLink,
  PlatformUser,
  ProgressUpdate,
  PublicUserRole,
  Review,
  ReviewStatus,
  ScheduleSession,
  StudyMaterial,
  TeacherProfile,
  TeachingMode,
  TestAttempt,
  ToastMessage,
  UserProfile,
  UserRole,
  VerificationStatus,
} from '../types';
import {
  formatNowTimeLabel,
  formatTodayLabel,
  generateInviteCode,
  getInitials,
  makeSafeDocId,
  sanitizeMultiline,
  sanitizeText,
  SCHEMA_LIMITS,
} from '../utils/validation';

const STORAGE_KEY = 'tuitionconnect_state_v1';

interface PersistedDemoState {
  teachers: TeacherProfile[];
  advertisements: Advertisement[];
  bookings: Booking[];
  enrolledStudents: EnrolledStudent[];
  schedule: ScheduleSession[];
  courses: Course[];
  materials: StudyMaterial[];
  assignments: Assignment[];
  tests: OnlineTest[];
  testAttempts: TestAttempt[];
  attendance: AttendanceRecord[];
  progressUpdates: ProgressUpdate[];
  messages: Message[];
  reviews: Review[];
  complaints: Complaint[];
  notifications: AppNotification[];
  parentLinks: ParentLink[];
  auditLogs: AuditLog[];
  platformUsers: PlatformUser[];
  favorites: string[];
  taxonomy: typeof INITIAL_TAXONOMY;
}

function defaultDemoState(): PersistedDemoState {
  return {
    teachers: INITIAL_TEACHERS,
    advertisements: INITIAL_ADVERTISEMENTS,
    bookings: INITIAL_BOOKINGS,
    enrolledStudents: INITIAL_ENROLLED_STUDENTS,
    schedule: INITIAL_SCHEDULE,
    courses: INITIAL_COURSES,
    materials: INITIAL_MATERIALS,
    assignments: INITIAL_ASSIGNMENTS,
    tests: INITIAL_TESTS,
    testAttempts: INITIAL_TEST_ATTEMPTS,
    attendance: INITIAL_ATTENDANCE,
    progressUpdates: INITIAL_PROGRESS_UPDATES,
    messages: INITIAL_MESSAGES,
    reviews: INITIAL_REVIEWS,
    complaints: INITIAL_COMPLAINTS,
    notifications: INITIAL_NOTIFICATIONS,
    parentLinks: INITIAL_PARENT_LINKS,
    auditLogs: INITIAL_AUDIT_LOGS,
    platformUsers: INITIAL_PLATFORM_USERS,
    favorites: ['t-anil'],
    taxonomy: INITIAL_TAXONOMY,
  };
}

function loadDemoState(): PersistedDemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultDemoState();
    const parsed = JSON.parse(raw) as Partial<PersistedDemoState> & { demoRole?: unknown };
    const { demoRole: _ignoredDemoRole, ...rest } = parsed;
    void _ignoredDemoRole;
    return { ...defaultDemoState(), ...rest };
  } catch {
    return defaultDemoState();
  }
}

function mergeById<T extends { id: string }>(base: T[], incoming: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of base) map.set(item.id, item);
  for (const item of incoming) map.set(item.id, item);
  return Array.from(map.values());
}

export interface RegistrationExtras {
  displayName?: string;
  phone?: string;
  city?: string;
  locality?: string;
  className?: string;
  board?: string;
  schoolName?: string;
  relationship?: string;
  preferredMode?: string;
  subjectsInterest?: string;
}

export const FIREBASE_AUTH_PROVIDERS_URL = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/providers`;

export interface TeacherRegistrationDraft {
  name: string;
  qualification: string;
  experienceYears: number;
  subjects: string[];
  classes: string[];
  boards: EducationBoard[];
  modes: TeachingMode[];
  city: string;
  monthlyFee: number;
  availability: string;
  bio: string;
  teachingDescription: string;
  documentName: string;
}

export interface AuthResult {
  ok: boolean;
  code?: string;
  message?: string;
  needsVerification?: boolean;
  wrongPortalRole?: UserRole;
  role?: UserRole;
  isAdmin?: boolean;
}

interface PendingRegistration {
  role: PublicUserRole;
  extras?: RegistrationExtras;
  teacherDraft?: TeacherRegistrationDraft;
  parentInviteCode?: string;
  parentRelationship?: 'Father' | 'Mother' | 'Legal Guardian';
}

const PENDING_REG_PREFIX = 'tc_pending_reg_v1_';

function savePendingRegistration(uid: string, pending: PendingRegistration): void {
  try {
    // Store only non-sensitive profile metadata while awaiting email verification (never passwords).
    sessionStorage.setItem(`${PENDING_REG_PREFIX}${uid}`, JSON.stringify(pending));
  } catch {
    // Ignore storage unavailability
  }
}

function readPendingRegistration(uid: string): PendingRegistration | null {
  try {
    const raw = sessionStorage.getItem(`${PENDING_REG_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingRegistration>;
    if (parsed.role !== 'student' && parsed.role !== 'parent' && parsed.role !== 'teacher') {
      return null;
    }
    return parsed as PendingRegistration;
  } catch {
    return null;
  }
}

function clearPendingRegistration(uid: string): void {
  try {
    sessionStorage.removeItem(`${PENDING_REG_PREFIX}${uid}`);
  } catch {
    // Ignore storage unavailability
  }
}

export function portalPathForRole(role: UserRole): string {
  if (role === 'admin') return '/admin-portal';
  if (role === 'teacher') return '/teacher-portal';
  if (role === 'parent') return '/portal?role=parent';
  return '/portal?role=student';
}

export function dashboardPathForRole(role: UserRole): string {
  if (role === 'admin') return '/admin';
  if (role === 'teacher') return '/teacher';
  if (role === 'parent') return '/parent';
  return '/student';
}

export function roleDisplayName(role: UserRole): string {
  if (role === 'admin') return 'Administrator';
  if (role === 'teacher') return 'Teacher';
  if (role === 'parent') return 'Parent';
  return 'Student';
}

function getFirebaseErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err && typeof (err as { code?: unknown }).code === 'string') {
    return (err as { code: string }).code;
  }
  return 'auth/unknown';
}

function mapAuthError(err: unknown, mode: 'login' | 'register' | 'reset' | 'google' | 'verify'): { code: string; message: string } {
  const code = getFirebaseErrorCode(err);
  switch (code) {
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return {
        code,
        message:
          'Email/Password sign-in is not yet enabled in this Firebase project. Enable it in the Firebase Console or use Google Sign-In.',
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      if (mode === 'reset') {
        return {
          code,
          message: 'If an account exists for that email, a password reset link has been sent.',
        };
      }
      return {
        code: 'auth/invalid-credential',
        message: 'Invalid email or password. Please check your credentials and try again.',
      };
    case 'auth/invalid-email':
      return { code, message: 'Please enter a valid email address.' };
    case 'auth/email-already-in-use':
      return {
        code,
        message: 'An account with this email already exists. Switch to Sign In instead.',
      };
    case 'auth/weak-password':
      return {
        code,
        message: 'Password is too weak. Use at least 8 characters with letters and numbers.',
      };
    case 'auth/user-disabled':
      return {
        code,
        message: 'This account has been disabled. Please contact an administrator.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        message: 'Too many attempts. Please wait a few minutes before trying again.',
      };
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return { code, message: 'Sign-in popup was closed before completing.' };
    case 'auth/popup-blocked':
      return {
        code,
        message: 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.',
      };
    case 'auth/network-request-failed':
      return { code, message: 'Network error. Check your internet connection and try again.' };
    case 'auth/requires-recent-login':
      return { code, message: 'Please sign out and sign in again to continue.' };
    default:
      if (mode === 'verify') {
        return { code, message: 'Could not verify your email status right now. Please try again.' };
      }
      return { code, message: 'Authentication could not be completed. Please try again.' };
  }
}

interface AppContextValue extends PersistedDemoState {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  emailVerified: boolean;
  pendingRole: PublicUserRole | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  activeRole: UserRole | null;
  isCloudSynced: boolean;
  compareIds: string[];
  toasts: ToastMessage[];
  loadingCloud: boolean;
  quotaExceeded: boolean;
  toast: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;
  signInWithGoogle: (
    expectedPortalRole: UserRole,
    extras?: RegistrationExtras,
    teacherDraft?: TeacherRegistrationDraft,
    parentInviteCode?: string,
  ) => Promise<AuthResult>;
  signInWithEmail: (email: string, password: string, expectedPortalRole: UserRole) => Promise<AuthResult>;
  registerWithEmail: (
    email: string,
    password: string,
    role: PublicUserRole,
    extras?: RegistrationExtras,
    teacherDraft?: TeacherRegistrationDraft,
    parentInviteCode?: string,
  ) => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  resendVerificationEmail: () => Promise<AuthResult>;
  refreshAuthUser: () => Promise<AuthResult>;
  signOutUser: () => Promise<void>;
  updateUserProfile: (patch: Partial<UserProfile>) => Promise<void>;
  registerTeacherProfile: (data: TeacherRegistrationDraft) => Promise<TeacherProfile>;
  toggleFavorite: (teacher: TeacherProfile) => Promise<void>;
  toggleCompare: (teacherId: string) => void;
  clearCompare: () => void;
  createBooking: (input: {
    type: BookingType;
    teacher: TeacherProfile;
    subject: string;
    className: string;
    board: string;
    mode: TeachingMode;
    preferredDate: string;
    timeSlot: string;
    notes: string;
    studentName?: string;
  }) => Promise<Booking>;
  updateBookingStatus: (id: string, status: BookingStatus) => Promise<void>;
  createAdvertisement: (input: {
    title: string;
    description: string;
    className: string;
    board: string;
    subject: string;
    mode: TeachingMode;
    city: string;
    monthlyFee: number;
    availability: string;
    maxStudents: number;
    experienceYears: number;
    status: 'Draft' | 'Pending Approval';
  }) => Promise<Advertisement>;
  updateAdvertisement: (id: string, patch: Partial<Advertisement>) => Promise<void>;
  deleteAdvertisement: (id: string) => Promise<void>;
  reviewAdvertisement: (id: string, status: AdStatus, adminNote: string) => Promise<void>;
  updateTeacherVerification: (id: string, status: VerificationStatus, adminNote: string) => Promise<void>;
  sendMessage: (
    threadId: string,
    recipientId: string,
    recipientName: string,
    senderRole: PublicUserRole,
    body: string,
  ) => Promise<void>;
  markThreadRead: (threadId: string) => void;
  addProgressUpdate: (input: {
    studentId: string;
    studentName: string;
    subject: string;
    topicCovered: string;
    lessonsCompleted: number;
    totalLessons: number;
    homeworkStatus: HomeworkStatus;
    testMarks: number;
    attendancePct: number;
    feedback: string;
    suggestions: string;
  }) => Promise<void>;
  markAttendance: (
    studentId: string,
    studentName: string,
    className: string,
    subject: string,
    date: string,
    status: AttendanceStatus,
  ) => void;
  scheduleLiveClass: (input: {
    subject: string;
    studentName: string;
    className: string;
    dateLabel: string;
    timeLabel: string;
    meetingLink: string;
    topic: string;
  }) => void;
  toggleLessonComplete: (courseId: string, lessonId: string) => void;
  createCourse: (input: {
    title: string;
    subject: string;
    className: string;
    board: EducationBoard;
    mode: TeachingMode;
  }) => void;
  addCourseLesson: (courseId: string, title: string, duration: string, videoRef: string) => void;
  approveCourse: (courseId: string) => void;
  createAssignment: (input: {
    title: string;
    subject: string;
    className: string;
    description: string;
    dueDate: string;
    maxMarks: number;
  }) => void;
  submitAssignment: (id: string, note: string, fileName: string) => void;
  evaluateAssignment: (id: string, marks: number, feedback: string) => void;
  createTest: (input: {
    title: string;
    subject: string;
    className: string;
    timeLimitMinutes: number;
    questions: McqQuestion[];
  }) => void;
  submitTestAttempt: (testId: string, studentName: string, answers: number[]) => TestAttempt | null;
  addStudyMaterial: (input: {
    title: string;
    subject: string;
    className: string;
    category: StudyMaterial['category'];
    fileName: string;
    sizeLabel: string;
  }) => void;
  submitReview: (bookingId: string, teacher: TeacherProfile, rating: number, comment: string) => Promise<void>;
  moderateReview: (id: string, status: ReviewStatus) => Promise<void>;
  fileComplaint: (subject: string, description: string, targetName: string, reporterRole: PublicUserRole) => Promise<void>;
  updateComplaint: (id: string, status: ComplaintStatus, resolutionNote: string) => Promise<void>;
  requestParentLink: (inviteCode: string, relationship: 'Father' | 'Mother' | 'Legal Guardian', parentName: string) => Promise<boolean>;
  respondParentLink: (id: string, status: 'Approved' | 'Rejected') => Promise<void>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (role: UserRole) => void;
  toggleUserStatus: (id: string) => void;
  addTaxonomyItem: (kind: 'subjects' | 'classes' | 'boards', value: string) => void;
  removeTaxonomyItem: (kind: 'subjects' | 'classes' | 'boards', value: string) => void;
  seedSampleCloudData: () => Promise<void>;
  resetDemoData: () => void;
  demoStudentProfile: UserProfile;
  updateDemoStudentProfile: (patch: Partial<UserProfile>) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedDemoState>(loadDemoState);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [pendingRole, setPendingRole] = useState<PublicUserRole | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [demoStudentProfile, setDemoStudentProfile] = useState<UserProfile>({
    uid: 'demo-student-rahul',
    displayName: 'Rahul Kumar',
    role: 'student',
    avatarUrl: '',
    city: 'Shivamogga',
    board: 'CBSE',
    className: 'Class 10',
    inviteCode: 'TC-STU-8492',
    seeded: false,
    email: 'rahul.kumar@student.in',
    phone: '+91 98450 12345',
    locality: 'Gopala Extension',
    schoolName: 'National Public School',
    preferredMode: 'Live Online',
    subjectsInterest: 'Mathematics, Science, English',
  });

  const authOperationInFlightRef = useRef(false);

  // Persist demo state to localStorage (debounced gently via effect)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const toast = useCallback((type: ToastMessage['type'], title: string, description?: string) => {
    const id = makeSafeDocId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleCloudFailure = useCallback(
    (err: unknown, op: OperationType, path: string, silent = false) => {
      if (isQuotaError(err)) {
        setQuotaExceeded(true);
        toast(
          'error',
          'Firestore Daily Quota Exceeded',
          'Free tier resets at midnight Pacific. Local changes remain active.',
        );
        return;
      }
      if (!silent) {
        handleFirestoreError(err, op, path);
      } else {
        console.warn(`Firestore ${op} on ${path} skipped:`, err);
      }
    },
    [toast],
  );

  const isAdmin = useMemo(() => {
    if (!firebaseUser || !emailVerified) return false;
    return firebaseUser.email === ADMIN_BOOTSTRAP_EMAIL || isAdminDoc;
  }, [firebaseUser, emailVerified, isAdminDoc]);

  const isCloudSynced = Boolean(firebaseUser && emailVerified && profile);

  const activeRole: UserRole | null = useMemo(() => {
    if (!firebaseUser || !emailVerified) return null;
    if (isAdmin) return 'admin';
    return profile?.role ?? null;
  }, [firebaseUser, emailVerified, isAdmin, profile]);

  // Load public catalog records (teachers_public, approved ads, published reviews) once on mount
  useEffect(() => {
    let cancelled = false;
    async function loadPublicCatalog() {
      try {
        const [teachersSnap, adsSnap, reviewsSnap] = await Promise.all([
          getDocs(
            query(
              collection(db, 'teachers_public'),
              where('verificationStatus', 'in', ['Verified', 'Pending', 'Under Review', 'Correction Required']),
              limit(50),
            ),
          ),
          getDocs(query(collection(db, 'advertisements'), where('status', '==', 'Approved'), limit(50))),
          getDocs(query(collection(db, 'reviews'), where('status', '==', 'Published'), limit(50))),
        ]);
        if (cancelled) return;

        const cloudTeachers: TeacherProfile[] = teachersSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || ''),
            name: String(data.name || ''),
            initials: getInitials(String(data.name || 'TC')),
            qualification: String(data.qualification || ''),
            experienceYears: Number(data.experienceYears || 0),
            subjects: Array.isArray(data.subjects) ? data.subjects.map(String) : [],
            classes: Array.isArray(data.classes) ? data.classes.map(String) : [],
            boards: Array.isArray(data.boards) ? (data.boards as EducationBoard[]) : ['CBSE'],
            modes: Array.isArray(data.modes) ? (data.modes as TeachingMode[]) : ['Live Online'],
            city: String(data.city || ''),
            monthlyFee: Number(data.monthlyFee || 0),
            availability: String(data.availability || 'Flexible'),
            availabilitySlot: 'Flexible',
            bio: String(data.bio || ''),
            teachingDescription: String(data.teachingDescription || ''),
            avatarUrl: data.avatarUrl ? String(data.avatarUrl) : undefined,
            rating: Number(data.rating || 0),
            reviewCount: Number(data.reviewCount || 0),
            verificationStatus: (data.verificationStatus as VerificationStatus) || 'Pending',
            demoAvailable: Boolean(data.demoAvailable),
            registrationDate: formatTodayLabel(),
            documents: [{ name: 'Submitted_Qualification.pdf', type: 'Qualification Proof', verified: data.verificationStatus === 'Verified' }],
            isCloud: true,
          };
        });

        const cloudAds: Advertisement[] = adsSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            teacherId: String(data.teacherId || ''),
            ownerId: String(data.ownerId || ''),
            teacherName: String(data.teacherName || ''),
            title: String(data.title || ''),
            description: String(data.description || ''),
            className: String(data.className || ''),
            board: String(data.board || ''),
            subject: String(data.subject || ''),
            mode: (data.mode as TeachingMode) || 'Live Online',
            city: String(data.city || ''),
            monthlyFee: Number(data.monthlyFee || 0),
            availability: String(data.availability || ''),
            maxStudents: Number(data.maxStudents || 0),
            experienceYears: Number(data.experienceYears || 0),
            status: (data.status as AdStatus) || 'Approved',
            adminNote: String(data.adminNote || ''),
            createdAtLabel: formatTodayLabel(),
            isCloud: true,
          };
        });

        const cloudReviews: Review[] = reviewsSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            bookingId: String(data.bookingId || ''),
            teacherId: String(data.teacherId || ''),
            teacherName: String(data.teacherName || ''),
            studentId: String(data.studentId || ''),
            studentName: String(data.studentName || ''),
            rating: Number(data.rating || 5),
            comment: String(data.comment || ''),
            status: (data.status as ReviewStatus) || 'Published',
            dateLabel: formatTodayLabel(),
            isCloud: true,
          };
        });

        if (cloudTeachers.length || cloudAds.length || cloudReviews.length) {
          setState((prev) => ({
            ...prev,
            teachers: mergeById(prev.teachers, cloudTeachers),
            advertisements: mergeById(prev.advertisements, cloudAds),
            reviews: mergeById(prev.reviews, cloudReviews),
          }));
        }
      } catch (err) {
        if (!cancelled) {
          handleCloudFailure(err, OperationType.LIST, 'teachers_public', true);
        }
      }
    }
    void loadPublicCatalog();
    return () => {
      cancelled = true;
    };
  }, [handleCloudFailure]);

  const loadUserCollections = useCallback(async (user: FirebaseUser, userIsAdmin: boolean) => {
    const queries: Promise<QuerySnapshot<DocumentData>>[] = [
      getDocs(query(collection(db, 'favorites'), where('userId', '==', user.uid), limit(50))),
      getDocs(query(collection(db, 'bookings'), where('studentId', '==', user.uid), limit(50))),
      getDocs(query(collection(db, 'bookings'), where('teacherOwnerId', '==', user.uid), limit(50))),
      getDocs(query(collection(db, 'advertisements'), where('ownerId', '==', user.uid), limit(50))),
      getDocs(query(collection(db, 'messages'), where('senderId', '==', user.uid), limit(50))),
      getDocs(query(collection(db, 'messages'), where('recipientId', '==', user.uid), limit(50))),
      getDocs(query(collection(db, 'complaints'), where('reporterId', '==', user.uid), limit(50))),
      getDocs(query(collection(db, 'notifications'), where('userId', '==', user.uid), limit(50))),
      getDocs(query(collection(db, 'parent_links'), where('parentId', '==', user.uid), limit(25))),
      getDocs(query(collection(db, 'parent_links'), where('studentId', '==', user.uid), limit(25))),
    ];
    if (userIsAdmin) {
      queries.push(
        getDocs(query(collection(db, 'advertisements'), limit(50))),
        getDocs(query(collection(db, 'complaints'), limit(50))),
        getDocs(query(collection(db, 'audit_logs'), limit(50))),
        getDocs(query(collection(db, 'bookings'), limit(50))),
      );
    }

    const results = await Promise.allSettled(queries);
    const docsOf = (idx: number): QueryDocumentSnapshot<DocumentData>[] => {
      const r = results[idx];
      if (r && r.status === 'fulfilled') {
        return r.value.docs;
      }
      return [];
    };

    const favIds = docsOf(0).map((d) => String(d.data().teacherId));
    const mapBooking = (d: QueryDocumentSnapshot<DocumentData>): Booking => {
      const data = d.data();
      return {
        id: d.id,
        type: (data.type as BookingType) || 'demo',
        studentId: String(data.studentId),
        studentName: String(data.studentName),
        teacherId: String(data.teacherId),
        teacherOwnerId: String(data.teacherOwnerId),
        teacherName: String(data.teacherName),
        subject: String(data.subject),
        className: String(data.className),
        board: String(data.board),
        mode: (data.mode as TeachingMode) || 'Live Online',
        preferredDate: String(data.preferredDate),
        timeSlot: String(data.timeSlot),
        monthlyFee: Number(data.monthlyFee || 0),
        status: (data.status as BookingStatus) || 'Pending',
        notes: String(data.notes || ''),
        createdAtLabel: formatTodayLabel(),
        isCloud: true,
      };
    };

    const cloudBookings = [
      ...docsOf(1).map(mapBooking),
      ...docsOf(2).map(mapBooking),
      ...(userIsAdmin ? docsOf(13).map(mapBooking) : []),
    ];

    const mapAd = (d: QueryDocumentSnapshot<DocumentData>): Advertisement => {
      const data = d.data();
      return {
        id: d.id,
        teacherId: String(data.teacherId),
        ownerId: String(data.ownerId),
        teacherName: String(data.teacherName),
        title: String(data.title),
        description: String(data.description || ''),
        className: String(data.className),
        board: String(data.board),
        subject: String(data.subject),
        mode: (data.mode as TeachingMode) || 'Live Online',
        city: String(data.city),
        monthlyFee: Number(data.monthlyFee || 0),
        availability: String(data.availability || ''),
        maxStudents: Number(data.maxStudents || 0),
        experienceYears: Number(data.experienceYears || 0),
        status: (data.status as AdStatus) || 'Draft',
        adminNote: String(data.adminNote || ''),
        createdAtLabel: formatTodayLabel(),
        isCloud: true,
      };
    };

    const cloudAds = [
      ...docsOf(3).map(mapAd),
      ...(userIsAdmin ? docsOf(10).map(mapAd) : []),
    ];

    const mapMsg = (d: QueryDocumentSnapshot<DocumentData>): Message => {
      const data = d.data();
      return {
        id: d.id,
        threadId: String(data.threadId),
        senderId: String(data.senderId),
        senderName: String(data.senderName),
        senderRole: (data.senderRole as PublicUserRole) || 'parent',
        recipientId: String(data.recipientId),
        recipientName: String(data.recipientName),
        body: String(data.body),
        read: Boolean(data.read),
        timestampLabel: formatNowTimeLabel(),
        isCloud: true,
      };
    };
    const cloudMessages = [...docsOf(4).map(mapMsg), ...docsOf(5).map(mapMsg)];

    const mapComplaint = (d: QueryDocumentSnapshot<DocumentData>): Complaint => {
      const data = d.data();
      return {
        id: d.id,
        reporterId: String(data.reporterId),
        reporterName: String(data.reporterName),
        reporterRole: (data.reporterRole as PublicUserRole) || 'parent',
        subject: String(data.subject),
        description: String(data.description),
        targetName: String(data.targetName || ''),
        status: (data.status as ComplaintStatus) || 'Open',
        resolutionNote: String(data.resolutionNote || ''),
        dateLabel: formatTodayLabel(),
        isCloud: true,
      };
    };
    const cloudComplaints = [
      ...docsOf(6).map(mapComplaint),
      ...(userIsAdmin ? docsOf(11).map(mapComplaint) : []),
    ];

    const cloudAudit: AuditLog[] = userIsAdmin
      ? docsOf(12).map((d) => {
          const data = d.data();
          return {
            id: d.id,
            actorId: String(data.actorId),
            actorEmail: String(data.actorEmail),
            action: String(data.action),
            targetType: String(data.targetType),
            targetId: String(data.targetId),
            summary: String(data.summary),
            timestampLabel: formatTodayLabel(),
            isCloud: true,
          };
        })
      : [];

    setState((prev) => ({
      ...prev,
      favorites: Array.from(new Set([...prev.favorites, ...favIds])),
      bookings: mergeById(prev.bookings, cloudBookings),
      advertisements: mergeById(prev.advertisements, cloudAds),
      messages: mergeById(prev.messages, cloudMessages),
      complaints: mergeById(prev.complaints, cloudComplaints),
      auditLogs: mergeById(prev.auditLogs, cloudAudit),
    }));
  }, []);

  const checkAdminMembership = useCallback(async (user: FirebaseUser): Promise<{ hasAdminDoc: boolean; userIsAdmin: boolean }> => {
    let hasAdminDoc = false;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      hasAdminDoc = adminSnap.exists();
    } catch {
      hasAdminDoc = false;
    }
    const userIsAdmin = Boolean(user.emailVerified && (user.email === ADMIN_BOOTSTRAP_EMAIL || hasAdminDoc));
    return { hasAdminDoc, userIsAdmin };
  }, []);

  const readExistingUserProfile = useCallback(async (user: FirebaseUser): Promise<UserProfile | null> => {
    const userRef = doc(db, 'users', user.uid);
    const privRef = doc(db, 'users', user.uid, 'private', 'info');
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) return null;
    const d = userSnap.data();
    let privData: Record<string, unknown> = {};
    try {
      const pSnap = await getDoc(privRef);
      if (pSnap.exists()) privData = pSnap.data();
    } catch {
      // Private doc optional
    }
    return {
      uid: user.uid,
      displayName: String(d.displayName || user.displayName || 'User'),
      role: (d.role as PublicUserRole) || 'student',
      avatarUrl: String(d.avatarUrl || user.photoURL || ''),
      city: String(d.city || ''),
      board: String(d.board || ''),
      className: String(d.className || ''),
      inviteCode: String(d.inviteCode || ''),
      seeded: Boolean(d.seeded),
      email: String(privData.email || user.email || ''),
      phone: String(privData.phone || ''),
      locality: String(privData.locality || ''),
      schoolName: String(privData.schoolName || ''),
      relationship: String(privData.relationship || ''),
      preferredMode: String(privData.preferredMode || ''),
      subjectsInterest: String(privData.subjectsInterest || ''),
    };
  }, []);

  const provisionVerifiedUserProfile = useCallback(
    async (user: FirebaseUser, pending: PendingRegistration): Promise<UserProfile> => {
      const chosenRole = pending.role;
      const extras = pending.extras;
      const userRef = doc(db, 'users', user.uid);
      const privRef = doc(db, 'users', user.uid, 'private', 'info');
      const displayName = sanitizeText(
        extras?.displayName || user.displayName || 'TuitionConnect User',
        SCHEMA_LIMITS.displayName.maxLength,
      );
      const inviteCode = chosenRole === 'student' ? generateInviteCode(user.uid) : '';
      const payload = {
        uid: user.uid,
        displayName,
        role: chosenRole,
        avatarUrl: sanitizeText(user.photoURL || '', SCHEMA_LIMITS.url.maxLength),
        city: sanitizeText(extras?.city || 'Shivamogga', SCHEMA_LIMITS.city.maxLength),
        board: sanitizeText(extras?.board || 'CBSE', SCHEMA_LIMITS.board.maxLength),
        className: sanitizeText(
          extras?.className || (chosenRole === 'student' ? 'Class 10' : ''),
          30,
        ),
        inviteCode,
        seeded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      // Create users/{uid} before private/info and teachers_public (required by firestore.rules exists checks).
      await setDoc(userRef, payload);
      await setDoc(privRef, {
        ownerId: user.uid,
        email: sanitizeText(user.email || '', SCHEMA_LIMITS.email.maxLength),
        phone: sanitizeText(extras?.phone || '', SCHEMA_LIMITS.phone.maxLength),
        locality: sanitizeText(extras?.locality || '', SCHEMA_LIMITS.locality.maxLength),
        schoolName: sanitizeText(extras?.schoolName || '', SCHEMA_LIMITS.schoolName.maxLength),
        relationship: sanitizeText(extras?.relationship || '', 40),
        preferredMode: sanitizeText(extras?.preferredMode || 'Live Online', 40),
        subjectsInterest: sanitizeText(extras?.subjectsInterest || '', 200),
        updatedAt: serverTimestamp(),
      });

      const draft = pending.teacherDraft;
      if (
        chosenRole === 'teacher' &&
        draft &&
        draft.name.trim().length >= 2 &&
        draft.qualification.trim().length >= 2 &&
        draft.city.trim().length >= 2
      ) {
        const tid = makeSafeDocId('t');
        const cleanTeacher: TeacherProfile = {
          id: tid,
          ownerId: user.uid,
          name: sanitizeText(draft.name, SCHEMA_LIMITS.displayName.maxLength),
          initials: getInitials(draft.name),
          qualification: sanitizeText(draft.qualification, SCHEMA_LIMITS.qualification.maxLength),
          experienceYears: Math.max(0, Math.min(60, Number(draft.experienceYears) || 0)),
          subjects: draft.subjects.slice(0, 8),
          classes: draft.classes.slice(0, 5),
          boards: draft.boards.slice(0, 3),
          modes: draft.modes.slice(0, 4),
          city: sanitizeText(draft.city, SCHEMA_LIMITS.city.maxLength),
          monthlyFee: Math.max(0, Math.min(100000, Number(draft.monthlyFee) || 0)),
          availability: sanitizeText(draft.availability, SCHEMA_LIMITS.availability.maxLength),
          availabilitySlot: 'Flexible',
          bio: sanitizeMultiline(draft.bio, SCHEMA_LIMITS.bio.maxLength),
          teachingDescription: sanitizeMultiline(draft.teachingDescription, SCHEMA_LIMITS.teachingDescription.maxLength),
          avatarUrl: user.photoURL || undefined,
          rating: 0,
          reviewCount: 0,
          verificationStatus: 'Pending',
          demoAvailable: true,
          registrationDate: formatTodayLabel(),
          documents: [{ name: sanitizeText(draft.documentName || 'Qualification_Certificate.pdf', 120), type: 'Qualification Proof', verified: false }],
          isCloud: true,
        };
        try {
          await setDoc(doc(db, 'teachers_public', tid), {
            ownerId: user.uid,
            name: cleanTeacher.name,
            qualification: cleanTeacher.qualification,
            experienceYears: cleanTeacher.experienceYears,
            subjects: cleanTeacher.subjects,
            classes: cleanTeacher.classes,
            boards: cleanTeacher.boards,
            modes: cleanTeacher.modes,
            city: cleanTeacher.city,
            monthlyFee: cleanTeacher.monthlyFee,
            availability: cleanTeacher.availability,
            bio: cleanTeacher.bio,
            teachingDescription: cleanTeacher.teachingDescription,
            avatarUrl: sanitizeText(cleanTeacher.avatarUrl || '', SCHEMA_LIMITS.url.maxLength),
            rating: 0,
            reviewCount: 0,
            verificationStatus: 'Pending',
            demoAvailable: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setState((prev) => ({ ...prev, teachers: [cleanTeacher, ...prev.teachers] }));
        } catch (err) {
          handleCloudFailure(err, OperationType.CREATE, `teachers_public/${tid}`, true);
        }
      }

      const rawCode = pending.parentInviteCode?.trim().toUpperCase();
      if (chosenRole === 'parent' && rawCode && SCHEMA_LIMITS.inviteCode.pattern.test(rawCode)) {
        const plId = makeSafeDocId('pl');
        const relationship = pending.parentRelationship || 'Father';
        const link: ParentLink = {
          id: plId,
          parentId: user.uid,
          parentName: displayName.length >= 2 ? displayName : 'Parent',
          studentId: 'demo-student-rahul',
          studentName: rawCode === 'TC-STU-8492' ? 'Rahul Kumar' : 'Linked Student',
          inviteCode: rawCode,
          relationship,
          status: 'Pending',
          dateLabel: formatTodayLabel(),
          isCloud: true,
        };
        try {
          await setDoc(doc(db, 'parent_links', plId), {
            parentId: user.uid,
            parentName: link.parentName,
            studentId: link.studentId,
            studentName: link.studentName,
            inviteCode: rawCode,
            relationship,
            status: 'Pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setState((prev) => ({ ...prev, parentLinks: [link, ...prev.parentLinks] }));
        } catch (err) {
          handleCloudFailure(err, OperationType.CREATE, `parent_links/${plId}`, true);
        }
      }

      clearPendingRegistration(user.uid);
      setPendingRole(null);

      return {
        uid: user.uid,
        displayName,
        role: chosenRole,
        avatarUrl: payload.avatarUrl,
        city: payload.city,
        board: payload.board,
        className: payload.className,
        inviteCode,
        seeded: false,
        email: user.email || '',
        phone: extras?.phone || '',
        locality: extras?.locality || '',
        schoolName: extras?.schoolName || '',
        relationship: extras?.relationship || '',
        preferredMode: extras?.preferredMode || 'Live Online',
        subjectsInterest: extras?.subjectsInterest || '',
      };
    },
    [handleCloudFailure],
  );

  // Auth state listener + scoped user data fetch
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (authOperationInFlightRef.current) {
        return;
      }
      setFirebaseUser(user);
      setEmailVerified(Boolean(user?.emailVerified));
      if (!user) {
        setProfile(null);
        setIsAdminDoc(false);
        setPendingRole(null);
        setAuthReady(true);
        return;
      }

      const pending = readPendingRegistration(user.uid);
      setPendingRole(pending?.role ?? null);

      if (!user.emailVerified) {
        setProfile(null);
        setIsAdminDoc(false);
        setAuthReady(true);
        return;
      }

      setLoadingCloud(true);
      try {
        const { hasAdminDoc, userIsAdmin } = await checkAdminMembership(user);
        setIsAdminDoc(hasAdminDoc);

        let loadedProfile = await readExistingUserProfile(user);
        if (!loadedProfile) {
          loadedProfile = await provisionVerifiedUserProfile(user, pending ?? { role: 'student' });
        } else if (pending) {
          clearPendingRegistration(user.uid);
          setPendingRole(null);
        }

        setProfile(loadedProfile);
        await loadUserCollections(user, userIsAdmin);
      } catch (err) {
        handleCloudFailure(err, OperationType.GET, `users/${user.uid}`, true);
      } finally {
        setLoadingCloud(false);
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [checkAdminMembership, readExistingUserProfile, provisionVerifiedUserProfile, loadUserCollections, handleCloudFailure]);

  const completeVerifiedSignIn = useCallback(
    async (
      user: FirebaseUser,
      expectedPortalRole: UserRole,
      pendingOverride?: PendingRegistration,
    ): Promise<AuthResult> => {
      const { hasAdminDoc, userIsAdmin } = await checkAdminMembership(user);

      if (expectedPortalRole === 'admin') {
        if (!userIsAdmin) {
          await signOut(auth);
          setFirebaseUser(null);
          setEmailVerified(false);
          setProfile(null);
          setIsAdminDoc(false);
          return {
            ok: false,
            code: 'auth/not-admin',
            message: 'Access denied. This account does not have administrator privileges.',
          };
        }
        const existing = await readExistingUserProfile(user);
        const loadedProfile =
          existing ?? (await provisionVerifiedUserProfile(user, { role: 'student', extras: { displayName: user.displayName || 'Administrator' } }));
        setFirebaseUser(user);
        setEmailVerified(true);
        setIsAdminDoc(hasAdminDoc);
        setProfile(loadedProfile);
        setAuthReady(true);
        void loadUserCollections(user, true);
        return { ok: true, role: 'admin', isAdmin: true };
      }

      const storedPending = readPendingRegistration(user.uid);
      const effectivePending = storedPending ?? pendingOverride;
      const existing = await readExistingUserProfile(user);

      if (existing) {
        if (storedPending) {
          clearPendingRegistration(user.uid);
          setPendingRole(null);
        }
        if (existing.role !== expectedPortalRole) {
          await signOut(auth);
          setFirebaseUser(null);
          setEmailVerified(false);
          setProfile(null);
          setIsAdminDoc(false);
          return {
            ok: false,
            code: 'auth/wrong-portal',
            wrongPortalRole: existing.role,
            message: `This account is registered as a ${roleDisplayName(existing.role)}. Please sign in through the ${roleDisplayName(existing.role)} portal.`,
          };
        }
        setFirebaseUser(user);
        setEmailVerified(true);
        setIsAdminDoc(hasAdminDoc);
        setProfile(existing);
        setAuthReady(true);
        void loadUserCollections(user, userIsAdmin);
        return { ok: true, role: existing.role, isAdmin: userIsAdmin };
      }

      const targetRole: PublicUserRole = effectivePending?.role ?? expectedPortalRole;
      const created = await provisionVerifiedUserProfile(
        user,
        effectivePending ?? { role: targetRole },
      );

      if (created.role !== expectedPortalRole) {
        await signOut(auth);
        setFirebaseUser(null);
        setEmailVerified(false);
        setProfile(null);
        setIsAdminDoc(false);
        return {
          ok: false,
          code: 'auth/wrong-portal',
          wrongPortalRole: created.role,
          message: `This account is registered as a ${roleDisplayName(created.role)}. Please sign in through the ${roleDisplayName(created.role)} portal.`,
        };
      }

      setFirebaseUser(user);
      setEmailVerified(true);
      setIsAdminDoc(hasAdminDoc);
      setProfile(created);
      setAuthReady(true);
      void loadUserCollections(user, userIsAdmin);
      return { ok: true, role: created.role, isAdmin: userIsAdmin };
    },
    [checkAdminMembership, readExistingUserProfile, provisionVerifiedUserProfile, loadUserCollections],
  );

  const signInWithGoogle: AppContextValue['signInWithGoogle'] = useCallback(
    async (expectedPortalRole, extras, teacherDraft, parentInviteCode) => {
      authOperationInFlightRef.current = true;
      setLoadingCloud(true);
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        const user = cred.user;
        if (!user.emailVerified) {
          setFirebaseUser(user);
          setEmailVerified(false);
          setProfile(null);
          setAuthReady(true);
          return { ok: true, needsVerification: true, role: expectedPortalRole };
        }
        const pendingOverride: PendingRegistration | undefined =
          expectedPortalRole === 'admin'
            ? undefined
            : {
                role: expectedPortalRole,
                extras,
                teacherDraft,
                parentInviteCode,
                parentRelationship: (extras?.relationship as 'Father' | 'Mother' | 'Legal Guardian') || undefined,
              };
        const result = await completeVerifiedSignIn(user, expectedPortalRole, pendingOverride);
        if (result.ok) {
          toast(
            'success',
            `Signed in as ${roleDisplayName(result.role ?? expectedPortalRole)}`,
            'Your account is connected to Firebase.',
          );
        }
        return result;
      } catch (err) {
        const mapped = mapAuthError(err, 'google');
        return { ok: false, code: mapped.code, message: mapped.message };
      } finally {
        setLoadingCloud(false);
        authOperationInFlightRef.current = false;
      }
    },
    [completeVerifiedSignIn, toast],
  );

  const signInWithEmail: AppContextValue['signInWithEmail'] = useCallback(
    async (email, password, expectedPortalRole) => {
      authOperationInFlightRef.current = true;
      setLoadingCloud(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const user = cred.user;
        if (!user.emailVerified) {
          const existingPending = readPendingRegistration(user.uid);
          if (!existingPending && expectedPortalRole !== 'admin') {
            savePendingRegistration(user.uid, { role: expectedPortalRole });
            setPendingRole(expectedPortalRole);
          } else {
            setPendingRole(existingPending?.role ?? null);
          }
          setFirebaseUser(user);
          setEmailVerified(false);
          setProfile(null);
          setAuthReady(true);
          return {
            ok: true,
            needsVerification: true,
            role: existingPending?.role ?? expectedPortalRole,
          };
        }
        const result = await completeVerifiedSignIn(user, expectedPortalRole);
        if (result.ok) {
          toast(
            'success',
            `Signed in as ${roleDisplayName(result.role ?? expectedPortalRole)}`,
            'Welcome back to TuitionConnect.',
          );
        }
        return result;
      } catch (err) {
        const mapped = mapAuthError(err, 'login');
        return { ok: false, code: mapped.code, message: mapped.message };
      } finally {
        setLoadingCloud(false);
        authOperationInFlightRef.current = false;
      }
    },
    [completeVerifiedSignIn, toast],
  );

  const registerWithEmail: AppContextValue['registerWithEmail'] = useCallback(
    async (email, password, role, extras, teacherDraft, parentInviteCode) => {
      authOperationInFlightRef.current = true;
      setLoadingCloud(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const user = cred.user;
        const cleanName = extras?.displayName?.trim();
        if (cleanName) {
          try {
            await updateProfile(user, { displayName: sanitizeText(cleanName, SCHEMA_LIMITS.displayName.maxLength) });
          } catch {
            // Display name will still be stored in Firestore profile upon verification
          }
        }
        const pending: PendingRegistration = {
          role,
          extras,
          teacherDraft,
          parentInviteCode,
          parentRelationship: (extras?.relationship as 'Father' | 'Mother' | 'Legal Guardian') || undefined,
        };
        savePendingRegistration(user.uid, pending);
        setPendingRole(role);

        if (!user.emailVerified) {
          try {
            await sendEmailVerification(user);
          } catch {
            // User can click Resend Verification Email on the gate screen
          }
          setFirebaseUser(user);
          setEmailVerified(false);
          setProfile(null);
          setAuthReady(true);
          toast(
            'info',
            'Verification email sent',
            'Check your inbox to verify your email address before opening your dashboard.',
          );
          return { ok: true, needsVerification: true, role };
        }

        const result = await completeVerifiedSignIn(user, role, pending);
        if (result.ok) {
          toast('success', `${roleDisplayName(role)} account created`, 'Welcome to TuitionConnect.');
        }
        return result;
      } catch (err) {
        const mapped = mapAuthError(err, 'register');
        return { ok: false, code: mapped.code, message: mapped.message };
      } finally {
        setLoadingCloud(false);
        authOperationInFlightRef.current = false;
      }
    },
    [completeVerifiedSignIn, toast],
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return {
        ok: true,
        message: 'If an account exists for that email, a password reset link has been sent.',
      };
    } catch (err) {
      const code = getFirebaseErrorCode(err);
      if (code === 'auth/user-not-found') {
        return {
          ok: true,
          message: 'If an account exists for that email, a password reset link has been sent.',
        };
      }
      const mapped = mapAuthError(err, 'reset');
      return { ok: false, code: mapped.code, message: mapped.message };
    }
  }, []);

  const resendVerificationEmail = useCallback(async (): Promise<AuthResult> => {
    const user = auth.currentUser;
    if (!user) {
      return { ok: false, code: 'auth/no-user', message: 'Please sign in first.' };
    }
    try {
      await sendEmailVerification(user);
      toast('success', 'Verification email resent', `Check ${user.email} (including spam folder).`);
      return { ok: true, message: 'Verification email sent.' };
    } catch (err) {
      const mapped = mapAuthError(err, 'verify');
      return { ok: false, code: mapped.code, message: mapped.message };
    }
  }, [toast]);

  const refreshAuthUser = useCallback(async (): Promise<AuthResult> => {
    const user = auth.currentUser;
    if (!user) {
      return { ok: false, code: 'auth/no-user', message: 'No active session found. Please sign in again.' };
    }
    authOperationInFlightRef.current = true;
    setLoadingCloud(true);
    try {
      await reload(user);
      await user.getIdToken(true);
      const refreshed = auth.currentUser ?? user;
      if (!refreshed.emailVerified) {
        setEmailVerified(false);
        return {
          ok: false,
          code: 'auth/email-not-verified',
          needsVerification: true,
          message: 'Your email is not verified yet. Click the link in your inbox, then try again.',
        };
      }
      const { hasAdminDoc, userIsAdmin } = await checkAdminMembership(refreshed);
      const pending = readPendingRegistration(refreshed.uid);
      let loadedProfile = await readExistingUserProfile(refreshed);
      if (!loadedProfile) {
        loadedProfile = await provisionVerifiedUserProfile(refreshed, pending ?? { role: 'student' });
      } else if (pending) {
        clearPendingRegistration(refreshed.uid);
        setPendingRole(null);
      }
      setFirebaseUser(refreshed);
      setEmailVerified(true);
      setIsAdminDoc(hasAdminDoc);
      setProfile(loadedProfile);
      setAuthReady(true);
      await loadUserCollections(refreshed, userIsAdmin);
      toast('success', 'Email verified', 'Your account is now active and synced.');
      return { ok: true, role: userIsAdmin ? 'admin' : loadedProfile.role, isAdmin: userIsAdmin };
    } catch (err) {
      const mapped = mapAuthError(err, 'verify');
      return { ok: false, code: mapped.code, message: mapped.message };
    } finally {
      setLoadingCloud(false);
      authOperationInFlightRef.current = false;
    }
  }, [checkAdminMembership, readExistingUserProfile, provisionVerifiedUserProfile, loadUserCollections, toast]);

  const signOutUser = useCallback(async () => {
    authOperationInFlightRef.current = true;
    try {
      await signOut(auth);
    } catch {
      // Ignore if not signed in
    } finally {
      authOperationInFlightRef.current = false;
    }
    setFirebaseUser(null);
    setEmailVerified(false);
    setProfile(null);
    setIsAdminDoc(false);
    setPendingRole(null);
    toast('info', 'Signed out', 'You have been signed out of TuitionConnect.');
  }, [toast]);

  const appendAudit = useCallback(
    async (action: string, targetType: string, targetId: string, summary: string) => {
      const id = makeSafeDocId('log');
      const entry: AuditLog = {
        id,
        actorId: firebaseUser?.uid || 'demo-admin',
        actorEmail: firebaseUser?.email || ADMIN_BOOTSTRAP_EMAIL,
        action,
        targetType,
        targetId,
        summary,
        timestampLabel: `${formatTodayLabel()}, ${formatNowTimeLabel()}`,
        isCloud: isAdmin,
      };
      setState((prev) => ({ ...prev, auditLogs: [entry, ...prev.auditLogs] }));
      if (isAdmin && firebaseUser) {
        try {
          await setDoc(doc(db, 'audit_logs', id), {
            actorId: firebaseUser.uid,
            actorEmail: sanitizeText(firebaseUser.email || ADMIN_BOOTSTRAP_EMAIL, SCHEMA_LIMITS.email.maxLength),
            action: sanitizeText(action, 80),
            targetType: sanitizeText(targetType, 60),
            targetId: targetId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128),
            summary: sanitizeText(summary, 400),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleCloudFailure(err, OperationType.CREATE, `audit_logs/${id}`, true);
        }
      }
    },
    [firebaseUser, isAdmin, handleCloudFailure],
  );

  const updateUserProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!profile || !firebaseUser) {
        setDemoStudentProfile((prev) => ({ ...prev, ...patch }));
        toast('success', 'Profile saved', 'Your demonstration profile was updated.');
        return;
      }
      const next: UserProfile = {
        ...profile,
        ...patch,
        displayName: sanitizeText(patch.displayName ?? profile.displayName, SCHEMA_LIMITS.displayName.maxLength),
        city: sanitizeText(patch.city ?? profile.city, SCHEMA_LIMITS.city.maxLength),
        board: sanitizeText(patch.board ?? profile.board, SCHEMA_LIMITS.board.maxLength),
        className: sanitizeText(patch.className ?? profile.className, 30),
      };
      setProfile(next);
      if (emailVerified) {
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            displayName: next.displayName,
            city: next.city,
            board: next.board,
            className: next.className,
            avatarUrl: sanitizeText(next.avatarUrl || '', SCHEMA_LIMITS.url.maxLength),
            inviteCode: next.inviteCode,
            seeded: next.seeded,
            updatedAt: serverTimestamp(),
          });
          await setDoc(
            doc(db, 'users', firebaseUser.uid, 'private', 'info'),
            {
              ownerId: firebaseUser.uid,
              email: sanitizeText(next.email || firebaseUser.email || '', SCHEMA_LIMITS.email.maxLength),
              phone: sanitizeText(next.phone || '', SCHEMA_LIMITS.phone.maxLength),
              locality: sanitizeText(next.locality || '', SCHEMA_LIMITS.locality.maxLength),
              schoolName: sanitizeText(next.schoolName || '', SCHEMA_LIMITS.schoolName.maxLength),
              relationship: sanitizeText(next.relationship || '', 40),
              preferredMode: sanitizeText(next.preferredMode || '', 40),
              subjectsInterest: sanitizeText(next.subjectsInterest || '', 200),
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
          toast('success', 'Profile updated', 'Saved securely to your Firestore account.');
        } catch (err) {
          handleCloudFailure(err, OperationType.UPDATE, `users/${firebaseUser.uid}`, true);
        }
      }
    },
    [profile, firebaseUser, emailVerified, toast, handleCloudFailure],
  );

  const registerTeacherProfile: AppContextValue['registerTeacherProfile'] = useCallback(
    async (data) => {
      const id = makeSafeDocId('t');
      const ownerId = firebaseUser?.uid || makeSafeDocId('demo_t');
      const teacher: TeacherProfile = {
        id,
        ownerId,
        name: sanitizeText(data.name, SCHEMA_LIMITS.displayName.maxLength),
        initials: getInitials(data.name),
        qualification: sanitizeText(data.qualification, SCHEMA_LIMITS.qualification.maxLength),
        experienceYears: Math.max(0, Math.min(60, Number(data.experienceYears) || 0)),
        subjects: data.subjects.slice(0, 8),
        classes: data.classes.slice(0, 5),
        boards: data.boards.slice(0, 3),
        modes: data.modes.slice(0, 4),
        city: sanitizeText(data.city, SCHEMA_LIMITS.city.maxLength),
        monthlyFee: Math.max(0, Math.min(100000, Number(data.monthlyFee) || 0)),
        availability: sanitizeText(data.availability, SCHEMA_LIMITS.availability.maxLength),
        availabilitySlot: 'Flexible',
        bio: sanitizeMultiline(data.bio, SCHEMA_LIMITS.bio.maxLength),
        teachingDescription: sanitizeMultiline(data.teachingDescription, SCHEMA_LIMITS.teachingDescription.maxLength),
        avatarUrl: firebaseUser?.photoURL || undefined,
        rating: 0,
        reviewCount: 0,
        verificationStatus: 'Pending',
        demoAvailable: true,
        registrationDate: formatTodayLabel(),
        documents: [{ name: sanitizeText(data.documentName || 'Qualification_Certificate.pdf', 120), type: 'Qualification Proof', verified: false }],
        isCloud: isCloudSynced,
      };
      setState((prev) => ({
        ...prev,
        teachers: [teacher, ...prev.teachers],
        notifications: [
          {
            id: makeSafeDocId('n'),
            userId: 'demo-admin',
            role: 'admin',
            title: 'New teacher registration',
            message: `${teacher.name} submitted verification documents (${teacher.qualification}).`,
            category: 'approval',
            read: false,
            timeLabel: 'Just now',
          },
          ...prev.notifications,
        ],
      }));
      if (isCloudSynced && firebaseUser) {
        try {
          await setDoc(doc(db, 'teachers_public', id), {
            ownerId: firebaseUser.uid,
            name: teacher.name,
            qualification: teacher.qualification,
            experienceYears: teacher.experienceYears,
            subjects: teacher.subjects,
            classes: teacher.classes,
            boards: teacher.boards,
            modes: teacher.modes,
            city: teacher.city,
            monthlyFee: teacher.monthlyFee,
            availability: teacher.availability,
            bio: teacher.bio,
            teachingDescription: teacher.teachingDescription,
            avatarUrl: sanitizeText(teacher.avatarUrl || '', SCHEMA_LIMITS.url.maxLength),
            rating: 0,
            reviewCount: 0,
            verificationStatus: 'Pending',
            demoAvailable: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleCloudFailure(err, OperationType.CREATE, `teachers_public/${id}`, true);
        }
      }
      toast('success', 'Teacher application submitted', 'Your profile is now pending administrator verification.');
      return teacher;
    },
    [firebaseUser, isCloudSynced, toast, handleCloudFailure],
  );

  const toggleFavorite = useCallback(
    async (teacher: TeacherProfile) => {
      const exists = state.favorites.includes(teacher.id);
      setState((prev) => ({
        ...prev,
        favorites: exists ? prev.favorites.filter((id) => id !== teacher.id) : [...prev.favorites, teacher.id],
      }));
      if (isCloudSynced && firebaseUser) {
        const docId = `${firebaseUser.uid}_${teacher.id}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
        try {
          if (exists) {
            await deleteDoc(doc(db, 'favorites', docId));
          } else {
            await setDoc(doc(db, 'favorites', docId), {
              userId: firebaseUser.uid,
              teacherId: teacher.id,
              teacherName: sanitizeText(teacher.name, SCHEMA_LIMITS.displayName.maxLength),
              createdAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleCloudFailure(err, exists ? OperationType.DELETE : OperationType.CREATE, `favorites/${docId}`, true);
        }
      }
      toast('info', exists ? 'Removed from favorites' : 'Added to favorites', teacher.name);
    },
    [state.favorites, isCloudSynced, firebaseUser, toast, handleCloudFailure],
  );

  const toggleCompare = useCallback(
    (teacherId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(teacherId)) return prev.filter((id) => id !== teacherId);
        if (prev.length >= 3) {
          toast('warning', 'Comparison limit reached', 'You can compare up to 3 teachers side-by-side.');
          return prev;
        }
        return [...prev, teacherId];
      });
    },
    [toast],
  );

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const createBooking: AppContextValue['createBooking'] = useCallback(
    async (input) => {
      const id = makeSafeDocId('bk');
      const studentId = firebaseUser?.uid || 'demo-student-rahul';
      const studentName = sanitizeText(
        input.studentName || profile?.displayName || demoStudentProfile.displayName,
        SCHEMA_LIMITS.displayName.maxLength,
      );
      const booking: Booking = {
        id,
        type: input.type,
        studentId,
        studentName,
        teacherId: input.teacher.id,
        teacherOwnerId: input.teacher.ownerId,
        teacherName: input.teacher.name,
        subject: sanitizeText(input.subject, 60),
        className: sanitizeText(input.className, 30),
        board: sanitizeText(input.board, 60),
        mode: input.mode,
        preferredDate: sanitizeText(input.preferredDate, 30),
        timeSlot: sanitizeText(input.timeSlot, 60),
        monthlyFee: input.teacher.monthlyFee,
        status: 'Pending',
        notes: sanitizeMultiline(input.notes, SCHEMA_LIMITS.notes.maxLength),
        createdAtLabel: formatTodayLabel(),
        isCloud: isCloudSynced,
      };
      setState((prev) => ({
        ...prev,
        bookings: [booking, ...prev.bookings],
        notifications: [
          {
            id: makeSafeDocId('n'),
            userId: input.teacher.ownerId,
            role: 'teacher',
            title: input.type === 'demo' ? 'New demo class request' : 'New tuition booking request',
            message: `${studentName} requested ${booking.subject} (${booking.preferredDate}, ${booking.timeSlot}).`,
            category: input.type === 'demo' ? 'demo' : 'booking',
            read: false,
            timeLabel: 'Just now',
          },
          ...prev.notifications,
        ],
      }));
      if (isCloudSynced && firebaseUser) {
        try {
          await setDoc(doc(db, 'bookings', id), {
            type: booking.type,
            studentId: firebaseUser.uid,
            studentName: booking.studentName,
            teacherId: booking.teacherId,
            teacherOwnerId: booking.teacherOwnerId,
            teacherName: booking.teacherName,
            subject: booking.subject,
            className: booking.className,
            board: booking.board,
            mode: booking.mode,
            preferredDate: booking.preferredDate,
            timeSlot: booking.timeSlot,
            monthlyFee: booking.monthlyFee,
            status: 'Pending',
            notes: booking.notes,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleCloudFailure(err, OperationType.CREATE, `bookings/${id}`, true);
        }
      }
      toast(
        'success',
        input.type === 'demo' ? 'Demo request sent' : 'Tuition booking requested',
        `Waiting for ${input.teacher.name} to confirm ${input.preferredDate}.`,
      );
      return booking;
    },
    [firebaseUser, profile, demoStudentProfile.displayName, isCloudSynced, toast, handleCloudFailure],
  );

  const updateBookingStatus = useCallback(
    async (id: string, status: BookingStatus) => {
      const target = state.bookings.find((b) => b.id === id);
      if (!target) return;
      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) => (b.id === id ? { ...b, status } : b)),
        notifications: [
          {
            id: makeSafeDocId('n'),
            userId: target.studentId,
            role: 'student',
            title: `${target.type === 'demo' ? 'Demo' : 'Booking'} ${status.toLowerCase()}`,
            message: `${target.subject} with ${target.teacherName} is now ${status}.`,
            category: target.type === 'demo' ? 'demo' : 'booking',
            read: false,
            timeLabel: 'Just now',
          },
          ...prev.notifications,
        ],
      }));
      const canSync =
        target.isCloud &&
        firebaseUser?.emailVerified &&
        (isAdmin || target.studentId === firebaseUser.uid || target.teacherOwnerId === firebaseUser.uid);
      if (canSync) {
        try {
          await updateDoc(doc(db, 'bookings', id), { status, updatedAt: serverTimestamp() });
        } catch (err) {
          handleCloudFailure(err, OperationType.UPDATE, `bookings/${id}`, true);
        }
      }
      toast('success', `Booking updated to ${status}`, `${target.subject} • ${target.studentName}`);
    },
    [state.bookings, firebaseUser, isAdmin, toast, handleCloudFailure],
  );

  const createAdvertisement: AppContextValue['createAdvertisement'] = useCallback(
    async (input) => {
      const id = makeSafeDocId('ad');
      const ownerId = firebaseUser?.uid || 'demo-teacher-anil';
      const teacherName = profile?.role === 'teacher' ? profile.displayName : 'Anil Kumar';
      const ad: Advertisement = {
        id,
        teacherId: 't-anil',
        ownerId,
        teacherName,
        teacherVerified: profile?.role !== 'teacher',
        title: sanitizeText(input.title, SCHEMA_LIMITS.adTitle.maxLength),
        description: sanitizeMultiline(input.description, SCHEMA_LIMITS.adDescription.maxLength),
        className: sanitizeText(input.className, SCHEMA_LIMITS.className.maxLength),
        board: sanitizeText(input.board, SCHEMA_LIMITS.board.maxLength),
        subject: sanitizeText(input.subject, 60),
        mode: input.mode,
        city: sanitizeText(input.city, SCHEMA_LIMITS.city.maxLength),
        monthlyFee: Math.max(0, Math.min(100000, Number(input.monthlyFee) || 0)),
        availability: sanitizeText(input.availability, SCHEMA_LIMITS.availability.maxLength),
        maxStudents: Math.max(0, Math.min(200, Number(input.maxStudents) || 0)),
        experienceYears: Math.max(0, Math.min(60, Number(input.experienceYears) || 0)),
        status: input.status,
        adminNote: '',
        createdAtLabel: formatTodayLabel(),
        isCloud: isCloudSynced,
      };
      setState((prev) => ({
        ...prev,
        advertisements: [ad, ...prev.advertisements],
      }));
      if (isCloudSynced && firebaseUser) {
        try {
          await setDoc(doc(db, 'advertisements', id), {
            teacherId: ad.teacherId,
            ownerId: firebaseUser.uid,
            teacherName: ad.teacherName,
            title: ad.title,
            description: ad.description,
            className: ad.className,
            board: ad.board,
            subject: ad.subject,
            mode: ad.mode,
            city: ad.city,
            monthlyFee: ad.monthlyFee,
            availability: ad.availability,
            maxStudents: ad.maxStudents,
            experienceYears: ad.experienceYears,
            status: ad.status,
            adminNote: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleCloudFailure(err, OperationType.CREATE, `advertisements/${id}`, true);
        }
      }
      toast(
        'success',
        input.status === 'Draft' ? 'Advertisement saved as draft' : 'Submitted for admin approval',
        ad.title,
      );
      return ad;
    },
    [firebaseUser, profile, isCloudSynced, toast, handleCloudFailure],
  );

  const updateAdvertisement = useCallback(
    async (id: string, patch: Partial<Advertisement>) => {
      const target = state.advertisements.find((a) => a.id === id);
      if (!target) return;
      const next = { ...target, ...patch };
      setState((prev) => ({
        ...prev,
        advertisements: prev.advertisements.map((a) => (a.id === id ? next : a)),
      }));
      if (target.isCloud && firebaseUser?.emailVerified && (target.ownerId === firebaseUser.uid || isAdmin)) {
        try {
          await updateDoc(doc(db, 'advertisements', id), {
            title: sanitizeText(next.title, SCHEMA_LIMITS.adTitle.maxLength),
            description: sanitizeMultiline(next.description, SCHEMA_LIMITS.adDescription.maxLength),
            className: sanitizeText(next.className, SCHEMA_LIMITS.className.maxLength),
            board: sanitizeText(next.board, SCHEMA_LIMITS.board.maxLength),
            subject: sanitizeText(next.subject, 60),
            mode: next.mode,
            city: sanitizeText(next.city, SCHEMA_LIMITS.city.maxLength),
            monthlyFee: next.monthlyFee,
            availability: sanitizeText(next.availability, SCHEMA_LIMITS.availability.maxLength),
            maxStudents: next.maxStudents,
            experienceYears: next.experienceYears,
            status: next.status === 'Approved' && !isAdmin ? 'Pending Approval' : next.status,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleCloudFailure(err, OperationType.UPDATE, `advertisements/${id}`, true);
        }
      }
      toast('success', 'Advertisement updated', `${next.title} (${next.status})`);
    },
    [state.advertisements, firebaseUser, isAdmin, toast, handleCloudFailure],
  );

  const deleteAdvertisement = useCallback(
    async (id: string) => {
      const target = state.advertisements.find((a) => a.id === id);
      if (!target) return;
      setState((prev) => ({
        ...prev,
        advertisements: prev.advertisements.filter((a) => a.id !== id),
      }));
      if (target.isCloud && firebaseUser?.emailVerified && (target.ownerId === firebaseUser.uid || isAdmin)) {
        try {
          await deleteDoc(doc(db, 'advertisements', id));
        } catch (err) {
          handleCloudFailure(err, OperationType.DELETE, `advertisements/${id}`, true);
        }
      }
      toast('info', 'Advertisement deleted', target.title);
    },
    [state.advertisements, firebaseUser, isAdmin, toast, handleCloudFailure],
  );

  const reviewAdvertisement = useCallback(
    async (id: string, status: AdStatus, adminNote: string) => {
      const target = state.advertisements.find((a) => a.id === id);
      if (!target) return;
      const cleanNote = sanitizeText(adminNote, SCHEMA_LIMITS.adminNote.maxLength);
      setState((prev) => ({
        ...prev,
        advertisements: prev.advertisements.map((a) =>
          a.id === id ? { ...a, status, adminNote: cleanNote } : a,
        ),
        notifications: [
          {
            id: makeSafeDocId('n'),
            userId: target.ownerId,
            role: 'teacher',
            title: `Advertisement ${status}`,
            message: `"${target.title}" is now ${status}.${cleanNote ? ` Note: ${cleanNote}` : ''}`,
            category: 'approval',
            read: false,
            timeLabel: 'Just now',
          },
          ...prev.notifications,
        ],
      }));
      if (target.isCloud && isAdmin) {
        try {
          await updateDoc(doc(db, 'advertisements', id), {
            status,
            adminNote: cleanNote,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleCloudFailure(err, OperationType.UPDATE, `advertisements/${id}`, true);
        }
      }
      await appendAudit(`AD_${status.toUpperCase().replace(/\s+/g, '_')}`, 'advertisement', id, `Marked "${target.title}" as ${status}.`);
      toast('success', `Listing ${status}`, target.title);
    },
    [state.advertisements, isAdmin, appendAudit, toast, handleCloudFailure],
  );

  const updateTeacherVerification = useCallback(
    async (id: string, status: VerificationStatus, adminNote: string) => {
      const target = state.teachers.find((t) => t.id === id);
      if (!target) return;
      const cleanNote = sanitizeText(adminNote, SCHEMA_LIMITS.adminNote.maxLength);
      setState((prev) => ({
        ...prev,
        teachers: prev.teachers.map((t) =>
          t.id === id
            ? {
                ...t,
                verificationStatus: status,
                adminNotes: cleanNote,
                documents: t.documents.map((docItem) => ({
                  ...docItem,
                  verified: status === 'Verified' ? true : docItem.verified,
                })),
              }
            : t,
        ),
      }));
      if (target.isCloud && isAdmin) {
        try {
          await updateDoc(doc(db, 'teachers_public', id), {
            verificationStatus: status,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleCloudFailure(err, OperationType.UPDATE, `teachers_public/${id}`, true);
        }
      }
      await appendAudit(`TEACHER_${status.toUpperCase().replace(/\s+/g, '_')}`, 'teacher', id, `Updated ${target.name} verification to ${status}.`);
      toast('success', `Teacher ${status}`, `${target.name} updated across marketplace.`);
    },
    [state.teachers, isAdmin, appendAudit, toast, handleCloudFailure],
  );

  const sendMessage = useCallback(
    async (
      threadId: string,
      recipientId: string,
      recipientName: string,
      senderRole: PublicUserRole,
      body: string,
    ) => {
      const cleanBody = sanitizeMultiline(body, SCHEMA_LIMITS.messageBody.maxLength);
      if (!cleanBody) return;
      const id = makeSafeDocId('msg');
      const senderId =
        firebaseUser?.uid ||
        (senderRole === 'parent'
          ? 'demo-parent-ramesh'
          : senderRole === 'teacher'
            ? 'demo-teacher-anil'
            : 'demo-student-rahul');
      const senderName =
        profile?.displayName ||
        (senderRole === 'parent'
          ? 'Mr. Ramesh Kumar'
          : senderRole === 'teacher'
            ? 'Anil Kumar'
            : 'Rahul Kumar');
      const msg: Message = {
        id,
        threadId,
        senderId,
        senderName,
        senderRole,
        recipientId,
        recipientName,
        body: cleanBody,
        read: false,
        timestampLabel: `Today, ${formatNowTimeLabel()}`,
        isCloud: isCloudSynced,
      };
      setState((prev) => ({ ...prev, messages: [...prev.messages, msg] }));
      if (isCloudSynced && firebaseUser) {
        try {
          await setDoc(doc(db, 'messages', id), {
            threadId: threadId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128),
            senderId: firebaseUser.uid,
            senderName: sanitizeText(senderName, 100),
            senderRole,
            recipientId: recipientId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128),
            recipientName: sanitizeText(recipientName, 100),
            body: cleanBody,
            read: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleCloudFailure(err, OperationType.CREATE, `messages/${id}`, true);
        }
      }
    },
    [firebaseUser, profile, isCloudSynced, handleCloudFailure],
  );

  const markThreadRead = useCallback((threadId: string) => {
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => (m.threadId === threadId ? { ...m, read: true } : m)),
    }));
  }, []);

  const addProgressUpdate: AppContextValue['addProgressUpdate'] = useCallback(
    async (input) => {
      const id = makeSafeDocId('pu');
      const teacherId = firebaseUser?.uid || 'demo-teacher-anil';
      const teacherName = profile?.role === 'teacher' ? profile.displayName : 'Anil Kumar';
      const entry: ProgressUpdate = {
        id,
        studentId: input.studentId,
        studentName: input.studentName,
        teacherId,
        teacherName,
        subject: input.subject,
        topicCovered: sanitizeText(input.topicCovered, SCHEMA_LIMITS.topicCovered.maxLength),
        lessonsCompleted: input.lessonsCompleted,
        totalLessons: Math.max(1, input.totalLessons),
        homeworkStatus: input.homeworkStatus,
        testMarks: Math.max(0, Math.min(100, input.testMarks)),
        attendancePct: Math.max(0, Math.min(100, input.attendancePct)),
        feedback: sanitizeMultiline(input.feedback, SCHEMA_LIMITS.feedback.maxLength),
        suggestions: sanitizeMultiline(input.suggestions, SCHEMA_LIMITS.suggestions.maxLength),
        dateLabel: formatTodayLabel(),
        isCloud: isCloudSynced,
      };
      const pct = Math.round((entry.lessonsCompleted / entry.totalLessons) * 100);
      setState((prev) => ({
        ...prev,
        progressUpdates: [entry, ...prev.progressUpdates],
        enrolledStudents: prev.enrolledStudents.map((s) =>
          s.id === input.studentId
            ? { ...s, progressPct: pct, attendancePct: entry.attendancePct, avgMarks: entry.testMarks, lastClass: formatTodayLabel() }
            : s,
        ),
        notifications: [
          {
            id: makeSafeDocId('n'),
            userId: 'demo-parent-ramesh',
            role: 'parent',
            title: 'Progress report updated',
            message: `${teacherName} published an update for ${entry.studentName} (${entry.subject}: ${entry.topicCovered}).`,
            category: 'progress',
            read: false,
            timeLabel: 'Just now',
          },
          ...prev.notifications,
        ],
      }));
      if (isCloudSynced && firebaseUser) {
        try {
          await setDoc(doc(db, 'progress_updates', id), {
            studentId: entry.studentId,
            studentName: entry.studentName,
            teacherId: firebaseUser.uid,
            teacherName: entry.teacherName,
            subject: entry.subject,
            topicCovered: entry.topicCovered,
            lessonsCompleted: entry.lessonsCompleted,
            totalLessons: entry.totalLessons,
            homeworkStatus: entry.homeworkStatus,
            testMarks: entry.testMarks,
            attendancePct: entry.attendancePct,
            feedback: entry.feedback,
            suggestions: entry.suggestions,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleCloudFailure(err, OperationType.CREATE, `progress_updates/${id}`, true);
        }
      }
      toast('success', 'Progress report published', `${entry.studentName} • ${entry.subject}`);
    },
    [firebaseUser, profile, isCloudSynced, toast, handleCloudFailure],
  );

  const markAttendance = useCallback(
    (studentId: string, studentName: string, className: string, subject: string, date: string, status: AttendanceStatus) => {
      const dayOfMonth = Number(date.split('-')[2]) || new Date().getDate();
      setState((prev) => {
        const existingIdx = prev.attendance.findIndex(
          (a) => a.studentId === studentId && a.date === date && a.subject === subject,
        );
        const rec: AttendanceRecord = {
          id: existingIdx >= 0 ? prev.attendance[existingIdx].id : makeSafeDocId('att'),
          studentId,
          studentName,
          className,
          subject,
          date,
          dayOfMonth,
          status,
        };
        const nextAttendance =
          existingIdx >= 0
            ? prev.attendance.map((a, i) => (i === existingIdx ? rec : a))
            : [rec, ...prev.attendance];
        return { ...prev, attendance: nextAttendance };
      });
      toast('success', 'Attendance recorded', `${studentName} marked ${status} (${date})`);
    },
    [toast],
  );

  const scheduleLiveClass: AppContextValue['scheduleLiveClass'] = useCallback(
    (input) => {
      const session: ScheduleSession = {
        id: makeSafeDocId('sch'),
        teacherId: 't-anil',
        teacherName: profile?.role === 'teacher' ? profile.displayName : 'Anil Kumar',
        mode: 'Live Online',
        ...input,
      };
      setState((prev) => ({ ...prev, schedule: [session, ...prev.schedule] }));
      toast('success', 'Live class scheduled', `${input.subject} • ${input.dateLabel}, ${input.timeLabel}`);
    },
    [profile, toast],
  );

  const toggleLessonComplete = useCallback((courseId: string, lessonId: string) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) => {
        if (c.id !== courseId) return c;
        const lessons = c.lessons.map((l) => (l.id === lessonId ? { ...l, completed: !l.completed } : l));
        const done = lessons.filter((l) => l.completed).length;
        const progress = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
        return { ...c, lessons, progress };
      }),
    }));
  }, []);

  const createCourse: AppContextValue['createCourse'] = useCallback(
    (input) => {
      const course: Course = {
        id: makeSafeDocId('crs'),
        teacherId: 't-anil',
        teacherName: profile?.role === 'teacher' ? profile.displayName : 'Anil Kumar',
        progress: 0,
        status: 'Pending Approval',
        enrolledCount: 0,
        lessons: [],
        ...input,
      };
      setState((prev) => ({ ...prev, courses: [course, ...prev.courses] }));
      toast('success', 'Course created', 'Submitted for administrator approval.');
    },
    [profile, toast],
  );

  const addCourseLesson = useCallback(
    (courseId: string, title: string, duration: string, videoRef: string) => {
      setState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) =>
          c.id === courseId
            ? {
                ...c,
                lessons: [
                  ...c.lessons,
                  { id: makeSafeDocId('l'), title, duration, completed: false, videoRef },
                ],
              }
            : c,
        ),
      }));
      toast('success', 'Lesson added', title);
    },
    [toast],
  );

  const approveCourse = useCallback(
    (courseId: string) => {
      const target = state.courses.find((c) => c.id === courseId);
      setState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => (c.id === courseId ? { ...c, status: 'Approved' } : c)),
      }));
      if (target) {
        void appendAudit('APPROVE_COURSE', 'course', courseId, `Approved course "${target.title}".`);
        toast('success', 'Course approved', target.title);
      }
    },
    [state.courses, appendAudit, toast],
  );

  const createAssignment: AppContextValue['createAssignment'] = useCallback(
    (input) => {
      const asg: Assignment = {
        id: makeSafeDocId('asg'),
        teacherName: profile?.role === 'teacher' ? profile.displayName : 'Anil Kumar',
        status: 'Pending',
        ...input,
      };
      setState((prev) => ({ ...prev, assignments: [asg, ...prev.assignments] }));
      toast('success', 'Assignment published', input.title);
    },
    [profile, toast],
  );

  const submitAssignment = useCallback(
    (id: string, note: string, fileName: string) => {
      setState((prev) => ({
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.id === id
            ? {
                ...a,
                status: 'Submitted',
                submissionNote: note,
                submissionFile: fileName || 'submission.pdf',
                submittedAt: formatTodayLabel(),
              }
            : a,
        ),
      }));
      toast('success', 'Assignment submitted', 'Your teacher can now evaluate your work.');
    },
    [toast],
  );

  const evaluateAssignment = useCallback(
    (id: string, marks: number, feedback: string) => {
      setState((prev) => ({
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.id === id
            ? { ...a, status: 'Evaluated', marksObtained: marks, teacherFeedback: feedback }
            : a,
        ),
      }));
      toast('success', 'Evaluation saved', 'Student and parent dashboards updated.');
    },
    [toast],
  );

  const createTest: AppContextValue['createTest'] = useCallback(
    (input) => {
      const test: OnlineTest = {
        id: makeSafeDocId('tst'),
        teacherName: profile?.role === 'teacher' ? profile.displayName : 'Anil Kumar',
        totalMarks: input.questions.length * 5,
        published: true,
        ...input,
      };
      setState((prev) => ({ ...prev, tests: [test, ...prev.tests] }));
      toast('success', 'MCQ test published', input.title);
    },
    [profile, toast],
  );

  const submitTestAttempt = useCallback(
    (testId: string, studentName: string, answers: number[]): TestAttempt | null => {
      const test = state.tests.find((t) => t.id === testId);
      if (!test) return null;
      const perQ = test.questions.length ? test.totalMarks / test.questions.length : 0;
      const correct = test.questions.filter((q, idx) => answers[idx] === q.correctIndex).length;
      const score = Math.round(correct * perQ);
      const attempt: TestAttempt = {
        id: makeSafeDocId('att'),
        testId,
        testTitle: test.title,
        subject: test.subject,
        studentName,
        score,
        totalMarks: test.totalMarks,
        completedAt: formatTodayLabel(),
      };
      setState((prev) => ({ ...prev, testAttempts: [attempt, ...prev.testAttempts] }));
      toast('success', 'Test submitted', `You scored ${score} / ${test.totalMarks}.`);
      return attempt;
    },
    [state.tests, toast],
  );

  const addStudyMaterial: AppContextValue['addStudyMaterial'] = useCallback(
    (input) => {
      const mat: StudyMaterial = {
        id: makeSafeDocId('mat'),
        teacherName: profile?.role === 'teacher' ? profile.displayName : 'Anil Kumar',
        uploadedAt: formatTodayLabel(),
        ...input,
      };
      setState((prev) => ({ ...prev, materials: [mat, ...prev.materials] }));
      toast('success', 'Study material uploaded', input.title);
    },
    [profile, toast],
  );

  const submitReview = useCallback(
    async (bookingId: string, teacher: TeacherProfile, rating: number, comment: string) => {
      const cleanComment = sanitizeMultiline(comment, SCHEMA_LIMITS.reviewComment.maxLength);
      const id = makeSafeDocId('rev');
      const studentId = firebaseUser?.uid || 'demo-student-rahul';
      const studentName = profile?.displayName || 'Rahul Kumar';
      const review: Review = {
        id,
        bookingId,
        teacherId: teacher.id,
        teacherName: teacher.name,
        studentId,
        studentName,
        rating: Math.max(1, Math.min(5, rating)),
        comment: cleanComment,
        status: 'Published',
        dateLabel: formatTodayLabel(),
        isCloud: isCloudSynced,
      };
      setState((prev) => ({
        ...prev,
        reviews: [review, ...prev.reviews],
        teachers: prev.teachers.map((t) => {
          if (t.id !== teacher.id) return t;
          const total = t.rating * t.reviewCount + review.rating;
          const count = t.reviewCount + 1;
          return { ...t, reviewCount: count, rating: Math.round((total / count) * 10) / 10 };
        }),
      }));
      const booking = state.bookings.find((b) => b.id === bookingId);
      if (isCloudSynced && firebaseUser && booking?.isCloud && booking.status === 'Completed') {
        try {
          await setDoc(doc(db, 'reviews', id), {
            bookingId,
            teacherId: teacher.id,
            studentId: firebaseUser.uid,
            studentName: sanitizeText(studentName, 100),
            rating: review.rating,
            comment: cleanComment,
            status: 'Published',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleCloudFailure(err, OperationType.CREATE, `reviews/${id}`, true);
        }
      }
      toast('success', 'Review published', `Thank you for reviewing ${teacher.name}.`);
    },
    [firebaseUser, profile, isCloudSynced, state.bookings, toast, handleCloudFailure],
  );

  const moderateReview = useCallback(
    async (id: string, status: ReviewStatus) => {
      const target = state.reviews.find((r) => r.id === id);
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) => (r.id === id ? { ...r, status } : r)),
      }));
      if (target?.isCloud && isAdmin) {
        try {
          await updateDoc(doc(db, 'reviews', id), { status, updatedAt: serverTimestamp() });
        } catch (err) {
          handleCloudFailure(err, OperationType.UPDATE, `reviews/${id}`, true);
        }
      }
      await appendAudit(`REVIEW_${status.toUpperCase()}`, 'review', id, `Set review status to ${status}.`);
      toast('info', `Review ${status.toLowerCase()}`);
    },
    [state.reviews, isAdmin, appendAudit, toast, handleCloudFailure],
  );

  const fileComplaint = useCallback(
    async (subject: string, description: string, targetName: string, reporterRole: PublicUserRole) => {
      const id = makeSafeDocId('cmp');
      const reporterId = firebaseUser?.uid || 'demo-parent-ramesh';
      const reporterName =
        profile?.displayName || (reporterRole === 'parent' ? 'Mr. Ramesh Kumar' : 'Rahul Kumar');
      const complaint: Complaint = {
        id,
        reporterId,
        reporterName,
        reporterRole,
        subject: sanitizeText(subject, SCHEMA_LIMITS.complaintSubject.maxLength),
        description: sanitizeMultiline(description, SCHEMA_LIMITS.complaintDescription.maxLength),
        targetName: sanitizeText(targetName, 120),
        status: 'Open',
        resolutionNote: '',
        dateLabel: formatTodayLabel(),
        isCloud: isCloudSynced,
      };
      setState((prev) => ({ ...prev, complaints: [complaint, ...prev.complaints] }));
      if (isCloudSynced && firebaseUser) {
        try {
          await setDoc(doc(db, 'complaints', id), {
            reporterId: firebaseUser.uid,
            reporterName: sanitizeText(reporterName, 100),
            reporterRole,
            subject: complaint.subject,
            description: complaint.description,
            targetName: complaint.targetName,
            status: 'Open',
            resolutionNote: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleCloudFailure(err, OperationType.CREATE, `complaints/${id}`, true);
        }
      }
      toast('success', 'Complaint submitted', 'An administrator will review and follow up shortly.');
    },
    [firebaseUser, profile, isCloudSynced, toast, handleCloudFailure],
  );

  const updateComplaint = useCallback(
    async (id: string, status: ComplaintStatus, resolutionNote: string) => {
      const target = state.complaints.find((c) => c.id === id);
      const cleanNote = sanitizeMultiline(resolutionNote, 1000);
      setState((prev) => ({
        ...prev,
        complaints: prev.complaints.map((c) =>
          c.id === id ? { ...c, status, resolutionNote: cleanNote } : c,
        ),
      }));
      if (target?.isCloud && isAdmin) {
        try {
          await updateDoc(doc(db, 'complaints', id), {
            status,
            resolutionNote: cleanNote,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleCloudFailure(err, OperationType.UPDATE, `complaints/${id}`, true);
        }
      }
      await appendAudit(`COMPLAINT_${status.toUpperCase().replace(/\s+/g, '_')}`, 'complaint', id, `Updated complaint "${target?.subject || id}" to ${status}.`);
      toast('success', `Complaint marked ${status}`);
    },
    [state.complaints, isAdmin, appendAudit, toast, handleCloudFailure],
  );

  const requestParentLink = useCallback(
    async (inviteCode: string, relationship: 'Father' | 'Mother' | 'Legal Guardian', parentName: string): Promise<boolean> => {
      const code = inviteCode.trim().toUpperCase();
      if (!SCHEMA_LIMITS.inviteCode.pattern.test(code)) {
        toast('error', 'Invalid invite code format', 'Expected format like TC-STU-8492.');
        return false;
      }
      const id = makeSafeDocId('pl');
      const link: ParentLink = {
        id,
        parentId: firebaseUser?.uid || 'demo-parent-ramesh',
        parentName: sanitizeText(parentName || 'Parent', 100),
        studentId: 'demo-student-rahul',
        studentName: code === 'TC-STU-8492' ? 'Rahul Kumar' : 'Linked Student',
        inviteCode: code,
        relationship,
        status: 'Pending',
        dateLabel: formatTodayLabel(),
        isCloud: isCloudSynced,
      };
      setState((prev) => ({
        ...prev,
        parentLinks: [link, ...prev.parentLinks],
        notifications: [
          {
            id: makeSafeDocId('n'),
            userId: 'demo-student-rahul',
            role: 'student',
            title: 'Parent linking request',
            message: `${link.parentName} (${relationship}) requested access using code ${code}.`,
            category: 'approval',
            read: false,
            timeLabel: 'Just now',
          },
          ...prev.notifications,
        ],
      }));
      if (isCloudSynced && firebaseUser) {
        try {
          await setDoc(doc(db, 'parent_links', id), {
            parentId: firebaseUser.uid,
            parentName: link.parentName,
            studentId: link.studentId,
            studentName: link.studentName,
            inviteCode: code,
            relationship,
            status: 'Pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleCloudFailure(err, OperationType.CREATE, `parent_links/${id}`, true);
        }
      }
      toast('success', 'Linking request sent', 'Student approval is required before records are shared.');
      return true;
    },
    [firebaseUser, isCloudSynced, toast, handleCloudFailure],
  );

  const respondParentLink = useCallback(
    async (id: string, status: 'Approved' | 'Rejected') => {
      setState((prev) => ({
        ...prev,
        parentLinks: prev.parentLinks.map((l) => (l.id === id ? { ...l, status } : l)),
      }));
      toast('success', `Parent link ${status.toLowerCase()}`);
    },
    [toast],
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback((role: UserRole) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.role === role ? { ...n, read: true } : n)),
    }));
  }, []);

  const toggleUserStatus = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        platformUsers: prev.platformUsers.map((u) =>
          u.id === id ? { ...u, status: u.status === 'Active' ? 'Suspended' : 'Active' } : u,
        ),
      }));
      void appendAudit('TOGGLE_USER_STATUS', 'user', id, `Toggled account status for user ${id}.`);
      toast('info', 'Account status updated');
    },
    [appendAudit, toast],
  );

  const addTaxonomyItem = useCallback(
    (kind: 'subjects' | 'classes' | 'boards', value: string) => {
      const clean = sanitizeText(value, 60);
      if (!clean) return;
      setState((prev) => {
        if (prev.taxonomy[kind].includes(clean)) return prev;
        return { ...prev, taxonomy: { ...prev.taxonomy, [kind]: [...prev.taxonomy[kind], clean] } };
      });
      toast('success', `Added to ${kind}`, clean);
    },
    [toast],
  );

  const removeTaxonomyItem = useCallback((kind: 'subjects' | 'classes' | 'boards', value: string) => {
    setState((prev) => ({
      ...prev,
      taxonomy: { ...prev.taxonomy, [kind]: prev.taxonomy[kind].filter((v) => v !== value) },
    }));
  }, []);

  const seedSampleCloudData = useCallback(async () => {
    if (!firebaseUser || !emailVerified || !profile) {
      toast('warning', 'Sign in required', 'Sign in with a verified account to seed sample records into Firestore.');
      return;
    }
    if (profile.seeded) {
      toast('info', 'Already seeded', 'Sample records have already been synced for your account.');
      return;
    }
    try {
      const batch = writeBatch(db);
      // Write <= 4 teacher docs (owner = current user, Pending) + 1 ad + user sentinel update = 6 ops
      const sampleTeachers = INITIAL_TEACHERS.slice(0, 3);
      for (const t of sampleTeachers) {
        const ref = doc(db, 'teachers_public', `${firebaseUser.uid.slice(0, 6)}_${t.id}`);
        batch.set(ref, {
          ownerId: firebaseUser.uid,
          name: t.name,
          qualification: t.qualification,
          experienceYears: t.experienceYears,
          subjects: t.subjects,
          classes: t.classes,
          boards: t.boards,
          modes: t.modes,
          city: t.city,
          monthlyFee: t.monthlyFee,
          availability: t.availability,
          bio: t.bio,
          teachingDescription: t.teachingDescription,
          avatarUrl: t.avatarUrl || '',
          rating: isAdmin ? t.rating : 0,
          reviewCount: isAdmin ? t.reviewCount : 0,
          verificationStatus: isAdmin ? t.verificationStatus : 'Pending',
          demoAvailable: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.update(doc(db, 'users', firebaseUser.uid), {
        seeded: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setProfile({ ...profile, seeded: true });
      toast('success', 'Sample cloud data saved', '3 teacher profiles written to Firestore.');
    } catch (err) {
      handleCloudFailure(err, OperationType.WRITE, 'teachers_public', true);
    }
  }, [firebaseUser, emailVerified, profile, isAdmin, toast, handleCloudFailure]);

  const resetDemoData = useCallback(() => {
    const fresh = defaultDemoState();
    setState(fresh);
    setCompareIds([]);
    toast('info', 'Demonstration data reset', 'All local sample records restored to defaults.');
  }, [toast]);

  const updateDemoStudentProfile = useCallback((patch: Partial<UserProfile>) => {
    setDemoStudentProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      authReady,
      firebaseUser,
      emailVerified,
      pendingRole,
      profile,
      isAdmin,
      activeRole,
      isCloudSynced,
      compareIds,
      toasts,
      loadingCloud,
      quotaExceeded,
      toast,
      dismissToast,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      refreshAuthUser,
      signOutUser,
      updateUserProfile,
      registerTeacherProfile,
      toggleFavorite,
      toggleCompare,
      clearCompare,
      createBooking,
      updateBookingStatus,
      createAdvertisement,
      updateAdvertisement,
      deleteAdvertisement,
      reviewAdvertisement,
      updateTeacherVerification,
      sendMessage,
      markThreadRead,
      addProgressUpdate,
      markAttendance,
      scheduleLiveClass,
      toggleLessonComplete,
      createCourse,
      addCourseLesson,
      approveCourse,
      createAssignment,
      submitAssignment,
      evaluateAssignment,
      createTest,
      submitTestAttempt,
      addStudyMaterial,
      submitReview,
      moderateReview,
      fileComplaint,
      updateComplaint,
      requestParentLink,
      respondParentLink,
      markNotificationRead,
      markAllNotificationsRead,
      toggleUserStatus,
      addTaxonomyItem,
      removeTaxonomyItem,
      seedSampleCloudData,
      resetDemoData,
      demoStudentProfile,
      updateDemoStudentProfile,
    }),
    [
      state,
      authReady,
      firebaseUser,
      emailVerified,
      pendingRole,
      profile,
      isAdmin,
      activeRole,
      isCloudSynced,
      compareIds,
      toasts,
      loadingCloud,
      quotaExceeded,
      toast,
      dismissToast,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      refreshAuthUser,
      signOutUser,
      updateUserProfile,
      registerTeacherProfile,
      toggleFavorite,
      toggleCompare,
      clearCompare,
      createBooking,
      updateBookingStatus,
      createAdvertisement,
      updateAdvertisement,
      deleteAdvertisement,
      reviewAdvertisement,
      updateTeacherVerification,
      sendMessage,
      markThreadRead,
      addProgressUpdate,
      markAttendance,
      scheduleLiveClass,
      toggleLessonComplete,
      createCourse,
      addCourseLesson,
      approveCourse,
      createAssignment,
      submitAssignment,
      evaluateAssignment,
      createTest,
      submitTestAttempt,
      addStudyMaterial,
      submitReview,
      moderateReview,
      fileComplaint,
      updateComplaint,
      requestParentLink,
      respondParentLink,
      markNotificationRead,
      markAllNotificationsRead,
      toggleUserStatus,
      addTaxonomyItem,
      removeTaxonomyItem,
      seedSampleCloudData,
      resetDemoData,
      demoStudentProfile,
      updateDemoStudentProfile,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
