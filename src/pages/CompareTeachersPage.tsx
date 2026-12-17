import React, { useState } from 'react';
import { Avatar, BrandLogo, EmptyState, Icon, StatusBadge, toneForStatus } from '../components/UI';
import { DemoBookingModal } from '../components/DemoBookingModal';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import type { TeacherProfile } from '../types';
import { formatRupees } from '../utils/validation';

export const CompareTeachersPage: React.FC = () => {
  const { teachers, compareIds, toggleCompare, clearCompare } = useApp();
  const { navigate } = useRouter();
  const [demoTeacher, setDemoTeacher] = useState<TeacherProfile | null>(null);

  const selected = compareIds
    .map((id) => teachers.find((t) => t.id === id))
    .filter((t): t is TeacherProfile => Boolean(t));

  const remaining = teachers.filter((t) => !compareIds.includes(t.id) && t.verificationStatus !== 'Rejected');

  const rows: { label: string; render: (t: TeacherProfile) => React.ReactNode }[] = [
    { label: 'Verification', render: (t) => <StatusBadge label={t.verificationStatus === 'Verified' ? 'Verified' : 'Verification Pending'} {...toneForStatus(t.verificationStatus === 'Verified' ? 'Verified' : 'Verification Pending')} /> },
    { label: 'Qualification', render: (t) => t.qualification },
    { label: 'Experience', render: (t) => <span className="tabular-nums">{t.experienceYears} years</span> },
    { label: 'Subjects', render: (t) => t.subjects.join(', ') },
    { label: 'Classes', render: (t) => `Classes ${t.classes.join(', ')}` },
    { label: 'Education Boards', render: (t) => t.boards.join(', ') },
    { label: 'Teaching Mode', render: (t) => t.modes.join(', ') },
    { label: 'Location', render: (t) => t.city },
    { label: 'Monthly Fees', render: (t) => <span className="font-title text-title-md text-navy tabular-nums">{formatRupees(t.monthlyFee)}/month</span> },
    { label: 'Availability', render: (t) => t.availability },
    { label: 'Rating', render: (t) => <span className="tabular-nums">★ {t.rating.toFixed(1)} ({t.reviewCount} reviews)</span> },
  ];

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
              <span>Find Tuition</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-md lg:px-xl py-xl flex flex-col gap-lg">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-md">
          <div>
            <p className="font-label text-label-md text-secondary-text mb-1">Home / Find Tuition / Compare</p>
            <h1 className="font-headline text-headline-lg text-navy">Compare Teachers ({selected.length} / 3)</h1>
          </div>
          <div className="flex flex-wrap items-center gap-sm">
            {selected.length < 3 && remaining.length > 0 && (
              <select
                aria-label="Add teacher to compare"
                value=""
                onChange={(e) => {
                  if (e.target.value) toggleCompare(e.target.value);
                }}
                className="rounded-[8px] border border-outline-strong bg-surface text-body-md text-navy"
              >
                <option value="">+ Add teacher to compare...</option>
                {remaining.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.subjects[0]} • {formatRupees(t.monthlyFee)}/mo)
                  </option>
                ))}
              </select>
            )}
            {selected.length > 0 && (
              <button
                type="button"
                onClick={clearCompare}
                className="px-3 py-2 rounded-[8px] border border-outline-strong text-on-surface-variant hover:bg-surface-variant font-label text-label-md"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {selected.length === 0 ? (
          <EmptyState
            icon="compare_arrows"
            title="No teachers selected for comparison"
            description="Select up to three teachers from the marketplace or use the selector above to compare qualifications, fees, boards, and ratings side-by-side."
            actionLabel="Browse Teachers"
            onAction={() => navigate('/find-tuition')}
          />
        ) : (
          <div className="bg-surface border border-outline rounded-md shadow-sm overflow-x-auto">
            <table className="w-full min-w-[640px] text-left border-collapse">
              <thead>
                <tr className="border-b border-outline">
                  <th className="p-lg w-48 font-label text-label-md text-secondary-text align-top">Attribute</th>
                  {selected.map((t) => (
                    <th key={t.id} className="p-lg border-l border-outline align-top">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <Avatar src={t.avatarUrl} name={t.name} size="md" />
                          <div>
                            <p className="font-title text-title-md text-navy">{t.name}</p>
                            <p className="font-label text-label-md text-secondary-text">{t.city}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCompare(t.id)}
                          aria-label={`Remove ${t.name}`}
                          className="text-secondary-text hover:text-error"
                        >
                          <Icon name="close" className="text-[18px]" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {rows.map((row) => (
                  <tr key={row.label}>
                    <td className="px-lg py-3.5 font-label text-label-md text-navy bg-background">{row.label}</td>
                    {selected.map((t) => (
                      <td key={t.id} className="px-lg py-3.5 border-l border-outline font-body text-body-md text-on-surface-variant">
                        {row.render(t)}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="px-lg py-md bg-background font-label text-label-md text-navy">Actions</td>
                  {selected.map((t) => (
                    <td key={t.id} className="px-lg py-md border-l border-outline">
                      <div className="flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => setDemoTeacher(t)}
                          className="w-full py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md"
                        >
                          Request Demo
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/teachers/${t.id}`)}
                          className="w-full py-2 rounded-[8px] border border-outline-strong text-navy hover:bg-surface-variant font-label text-label-md"
                        >
                          View Profile
                        </button>
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </main>

      <DemoBookingModal teacher={demoTeacher} type="demo" onClose={() => setDemoTeacher(null)} />
    </div>
  );
};
