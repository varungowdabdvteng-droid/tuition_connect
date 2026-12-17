export type UserRole = 'student' | 'parent' | 'teacher' | 'admin';
export type PublicUserRole = 'student' | 'parent' | 'teacher';

export type TeachingMode = 'Home Tuition' | 'Tuition Centre' | 'Live Online' | 'Recorded Course';
export type EducationBoard = 'CBSE' | 'ICSE' | 'Karnataka State Board';
export type VerificationStatus = 'Pending' | 'Under Review' | 'Verified' | 'Rejected' | 'Correction Required';
export type AdStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected' | 'Suspended';
export type BookingStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Confirmed' | 'Completed' | 'Cancelled';
export type BookingType = 'demo' | 'tuition';
export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Class Cancelled';
export type ComplaintStatus = 'Open' | 'In Review' | 'Resolved';
export type ReviewStatus = 'Published' | 'Hidden';
export type ParentLinkStatus = 'Pending' | 'Approved' | 'Rejected';
export type HomeworkStatus = 'Completed' | 'In Progress' | 'Pending' | 'Late';
export type NotificationCategory = 'booking' | 'demo' | 'assignment' | 'test' | 'progress' | 'approval';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: PublicUserRole;
  avatarUrl: string;
  city: string;
  board: string;
  className: string;
  inviteCode: string;
  seeded: boolean;
  email?: string;
  phone?: string;
  locality?: string;
  schoolName?: string;
  relationship?: string;
  preferredMode?: string;
  subjectsInterest?: string;
}

export interface TeacherProfile {
  id: string;
  ownerId: string;
  name: string;
  initials: string;
  qualification: string;
  experienceYears: number;
  subjects: string[];
  classes: string[];
  boards: EducationBoard[];
  modes: TeachingMode[];
  city: string;
  centreName?: string;
  monthlyFee: number;
  availability: string;
  availabilitySlot: 'Evening' | 'Morning' | 'Weekend' | 'Flexible';
  bio: string;
  teachingDescription: string;
  avatarUrl?: string;
  rating: number;
  reviewCount: number;
  verificationStatus: VerificationStatus;
  demoAvailable: boolean;
  registrationDate: string;
  documents: { name: string; type: string; verified: boolean }[];
  adminNotes?: string;
  isCloud?: boolean;
}

export interface Advertisement {
  id: string;
  teacherId: string;
  ownerId: string;
  teacherName: string;
  teacherVerified?: boolean;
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
  status: AdStatus;
  adminNote: string;
  createdAtLabel: string;
  isCloud?: boolean;
}

export interface Booking {
  id: string;
  type: BookingType;
  studentId: string;
  studentName: string;
  teacherId: string;
  teacherOwnerId: string;
  teacherName: string;
  subject: string;
  className: string;
  board: string;
  mode: TeachingMode;
  preferredDate: string;
  timeSlot: string;
  monthlyFee: number;
  status: BookingStatus;
  notes: string;
  createdAtLabel: string;
  isCloud?: boolean;
}

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: PublicUserRole;
  recipientId: string;
  recipientName: string;
  body: string;
  read: boolean;
  timestampLabel: string;
  isCloud?: boolean;
}

export interface ProgressUpdate {
  id: string;
  studentId: string;
  studentName: string;
  teacherId: string;
  teacherName: string;
  subject: string;
  topicCovered: string;
  lessonsCompleted: number;
  totalLessons: number;
  homeworkStatus: HomeworkStatus;
  testMarks: number;
  attendancePct: number;
  feedback: string;
  suggestions: string;
  dateLabel: string;
  isCloud?: boolean;
}

export interface CourseLesson {
  id: string;
  title: string;
  duration: string;
  completed: boolean;
  videoRef: string;
}

export interface Course {
  id: string;
  teacherId: string;
  teacherName: string;
  title: string;
  subject: string;
  className: string;
  board: EducationBoard;
  mode: TeachingMode;
  progress: number;
  status: 'Approved' | 'Pending Approval';
  enrolledCount: number;
  lessons: CourseLesson[];
}

export interface ScheduleSession {
  id: string;
  subject: string;
  teacherName: string;
  teacherId: string;
  studentName: string;
  className: string;
  dateLabel: string;
  timeLabel: string;
  mode: TeachingMode;
  meetingLink?: string;
  topic: string;
}

export interface StudyMaterial {
  id: string;
  title: string;
  subject: string;
  className: string;
  category: 'PDF Notes' | 'Worksheet' | 'Question Paper' | 'Practice Material' | 'Chapter Summary';
  teacherName: string;
  fileName: string;
  uploadedAt: string;
  sizeLabel: string;
}

export interface Assignment {
  id: string;
  title: string;
  subject: string;
  className: string;
  teacherName: string;
  description: string;
  dueDate: string;
  maxMarks: number;
  status: 'Pending' | 'Submitted' | 'Evaluated';
  submissionNote?: string;
  submissionFile?: string;
  submittedAt?: string;
  marksObtained?: number;
  teacherFeedback?: string;
}

export interface McqQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface OnlineTest {
  id: string;
  title: string;
  subject: string;
  className: string;
  teacherName: string;
  timeLimitMinutes: number;
  totalMarks: number;
  published: boolean;
  questions: McqQuestion[];
}

export interface TestAttempt {
  id: string;
  testId: string;
  testTitle: string;
  subject: string;
  studentName: string;
  score: number;
  totalMarks: number;
  completedAt: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  subject: string;
  date: string;
  dayOfMonth: number;
  status: AttendanceStatus;
}

export interface Review {
  id: string;
  bookingId: string;
  teacherId: string;
  teacherName: string;
  studentId: string;
  studentName: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  dateLabel: string;
  isCloud?: boolean;
}

export interface Complaint {
  id: string;
  reporterId: string;
  reporterName: string;
  reporterRole: PublicUserRole;
  subject: string;
  description: string;
  targetName: string;
  status: ComplaintStatus;
  resolutionNote: string;
  dateLabel: string;
  isCloud?: boolean;
}

export interface AppNotification {
  id: string;
  userId: string;
  role: UserRole;
  title: string;
  message: string;
  category: NotificationCategory;
  read: boolean;
  timeLabel: string;
  isCloud?: boolean;
}

export interface ParentLink {
  id: string;
  parentId: string;
  parentName: string;
  studentId: string;
  studentName: string;
  inviteCode: string;
  relationship: 'Father' | 'Mother' | 'Legal Guardian';
  status: ParentLinkStatus;
  dateLabel: string;
  isCloud?: boolean;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  timestampLabel: string;
  isCloud?: boolean;
}

export interface PlatformUser {
  id: string;
  name: string;
  role: PublicUserRole;
  city: string;
  classOrSubject: string;
  board: string;
  status: 'Active' | 'Suspended';
  joinedDate: string;
}

export interface EnrolledStudent {
  id: string;
  name: string;
  className: string;
  board: string;
  subject: string;
  bookingStatus: BookingStatus;
  attendancePct: number;
  progressPct: number;
  lastClass: string;
  avgMarks: number;
  parentName: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

export interface MatchResult {
  teacher: TeacherProfile;
  score: number;
  reasons: string[];
}
