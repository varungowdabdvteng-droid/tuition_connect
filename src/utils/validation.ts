import type { MatchResult, TeacherProfile } from '../types';

/**
 * Exact limits synchronized verbatim with firebase-blueprint.json
 */
export const SCHEMA_LIMITS = {
  id: { maxLength: 128, pattern: /^[a-zA-Z0-9_-]+$/ },
  inviteCode: { maxLength: 24, pattern: /^TC-STU-[A-Z0-9]{4,10}$/ },
  displayName: { minLength: 1, maxLength: 100 },
  email: { maxLength: 160, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  phone: { maxLength: 30 },
  city: { minLength: 2, maxLength: 80 },
  board: { minLength: 2, maxLength: 60 },
  className: { minLength: 1, maxLength: 40 },
  locality: { maxLength: 120 },
  schoolName: { maxLength: 140 },
  qualification: { minLength: 2, maxLength: 140 },
  bio: { maxLength: 600 },
  teachingDescription: { maxLength: 1200 },
  adTitle: { minLength: 4, maxLength: 140 },
  adDescription: { maxLength: 1500 },
  availability: { maxLength: 120 },
  notes: { maxLength: 600 },
  messageBody: { minLength: 1, maxLength: 2000 },
  topicCovered: { minLength: 2, maxLength: 200 },
  feedback: { maxLength: 1000 },
  suggestions: { maxLength: 600 },
  complaintSubject: { minLength: 3, maxLength: 160 },
  complaintDescription: { minLength: 5, maxLength: 2000 },
  reviewComment: { minLength: 4, maxLength: 1000 },
  adminNote: { maxLength: 500 },
  url: { maxLength: 1000 },
} as const;

export function sanitizeText(value: string, maxLength: number): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function sanitizeMultiline(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length <= SCHEMA_LIMITS.email.maxLength && SCHEMA_LIMITS.email.pattern.test(trimmed);
}

export function isValidInviteCode(code: string): boolean {
  const trimmed = code.trim().toUpperCase();
  return (
    trimmed.length <= SCHEMA_LIMITS.inviteCode.maxLength &&
    SCHEMA_LIMITS.inviteCode.pattern.test(trimmed)
  );
}

export function evaluatePasswordStrength(password: string): {
  label: string;
  tone: 'neutral' | 'error' | 'warning' | 'success';
  score: number;
} {
  if (!password.length) {
    return { label: 'Strength: Enter password', tone: 'neutral', score: 0 };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (password.length < 6 || score <= 1) {
    return { label: 'Strength: Weak (add more characters)', tone: 'error', score: 1 };
  }
  if (score <= 3) {
    return { label: 'Strength: Moderate', tone: 'warning', score: 2 };
  }
  return { label: 'Strength: Strong', tone: 'success', score: 3 };
}

export function formatRupees(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function generateInviteCode(seed?: string): string {
  const source = (seed || Math.random().toString(36).slice(2)).replace(/[^A-Z0-9]/gi, '').toUpperCase();
  const suffix = (source + '8492').slice(0, 4);
  return `TC-STU-${suffix}`;
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'TC';
}

export function formatTodayLabel(): string {
  return new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatNowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function makeSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

/**
 * Transparent rule-based Smart Tutor Matching calculation (no AI claims).
 */
export function computeTutorMatches(
  teachers: TeacherProfile[],
  prefs: {
    className: string;
    board: string;
    city: string;
    maxBudget: number;
    preferredMode: string;
    subjects: string[];
  },
): MatchResult[] {
  const classDigit = prefs.className.replace(/\D/g, '') || '10';
  return teachers
    .filter((t) => t.verificationStatus !== 'Rejected')
    .map((teacher) => {
      let score = 40;
      const reasons: string[] = [];

      if (teacher.classes.includes(classDigit)) {
        score += 14;
        reasons.push(`Class ${classDigit}`);
      }
      if (teacher.boards.some((b) => b.toLowerCase().includes(prefs.board.toLowerCase()))) {
        score += 12;
        reasons.push(prefs.board);
      }
      const matchedSubject = teacher.subjects.find((s) =>
        prefs.subjects.some((ps) => s.toLowerCase().includes(ps.toLowerCase())),
      );
      if (matchedSubject) {
        score += 12;
        reasons.push(matchedSubject);
      }
      if (teacher.city.toLowerCase() === prefs.city.toLowerCase()) {
        score += 10;
        reasons.push(prefs.city);
      }
      if (teacher.modes.some((m) => m.toLowerCase().includes(prefs.preferredMode.toLowerCase()))) {
        score += 6;
        reasons.push(prefs.preferredMode);
      } else if (teacher.modes.includes('Live Online')) {
        score += 5;
        reasons.push('Live Online');
      }
      if (teacher.monthlyFee <= prefs.maxBudget) {
        score += 6;
        reasons.push(`within ${formatRupees(prefs.maxBudget)} budget`);
      }
      if (teacher.verificationStatus === 'Verified') {
        score += 4;
      }

      const clamped = Math.min(98, Math.max(52, score));
      return { teacher, score: clamped, reasons: reasons.slice(0, 3) };
    })
    .sort((a, b) => b.score - a.score);
}
