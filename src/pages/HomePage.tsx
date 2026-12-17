import React, { useState } from 'react';
import { Avatar, BrandLogo, Icon, Modal, ResilientImage, StatusBadge, toneForStatus } from '../components/UI';
import { DemoBookingModal } from '../components/DemoBookingModal';
import { PortalLoginMenu } from '../components/PortalLoginMenu';
import { STITCH_IMAGES } from '../data/demoData';
import { dashboardPathForRole, useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import type { TeacherProfile } from '../types';
import { formatRupees } from '../utils/validation';

const INFO_MODALS = {
  privacy: {
    title: 'Privacy Policy',
    body: 'TuitionConnect isolates sensitive student, parent, and teacher contact details from public marketplace listings. Private home addresses and phone numbers are never displayed publicly. Parent access to student academic records requires an invite code and explicit student approval.',
  },
  terms: {
    title: 'Terms and Conditions',
    body: 'Educators must submit authentic qualification documents for administrator verification before displaying a Verified badge. Tuition advertisements are reviewed prior to publication. Monthly fee terms are agreed directly between families and teachers with transparent upfront pricing.',
  },
  help: {
    title: 'Help Centre & Contact',
    body: 'Need help choosing a tutor, linking a parent account, or completing teacher verification? Reach our academic support desk at support@tuitionconnect.in (Monday–Saturday, 9:00 AM – 7:00 PM IST).',
  },
} as const;

export const HomePage: React.FC = () => {
  const { teachers, taxonomy, firebaseUser, emailVerified, activeRole, pendingRole, toast } = useApp();
  const { navigate } = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoTeacher, setDemoTeacher] = useState<TeacherProfile | null>(null);
  const [infoKey, setInfoKey] = useState<keyof typeof INFO_MODALS | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  const featuredTeachers = teachers.slice(0, 3);
  const isSignedInVerified = Boolean(firebaseUser && emailVerified && activeRole);

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-surface border-b border-outline">
        <div className="max-w-7xl mx-auto px-md lg:px-xl h-16 flex items-center justify-between gap-md">
          <BrandLogo subtitle="Discover. Connect. Teach. Grow." onClick={() => navigate('/')} />

          <nav className="hidden lg:flex items-center gap-lg" aria-label="Main navigation">
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="font-label text-label-lg text-primary whitespace-nowrap"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigate('/find-tuition')}
              className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change whitespace-nowrap"
            >
              Find Tuition
            </button>
            <button
              type="button"
              onClick={() => navigate('/home#how-it-works')}
              className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change whitespace-nowrap"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => navigate('/home#why-tuitionconnect')}
              className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change whitespace-nowrap"
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => navigate('/home#footer')}
              className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change whitespace-nowrap"
            >
              Contact
            </button>
          </nav>

          <div className="hidden lg:flex items-center gap-sm shrink-0">
            <PortalLoginMenu />
            {!firebaseUser && (
              <button
                type="button"
                onClick={() => navigate('/portal?tab=register')}
                className="inline-flex items-center justify-center px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change font-label text-label-lg whitespace-nowrap"
              >
                Get Started
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-[8px] border border-outline bg-surface text-navy"
          >
            <Icon name={mobileMenuOpen ? 'close' : 'menu'} className="text-[22px]" />
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-outline bg-surface px-md py-md flex flex-col gap-sm">
            {[
              { label: 'Home', to: '/home', active: true },
              { label: 'Find Tuition', to: '/find-tuition' },
              { label: 'How It Works', to: '/home#how-it-works' },
              { label: 'About Us', to: '/home#why-tuitionconnect' },
              { label: 'Contact', to: '/home#footer' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  navigate(item.to);
                  setMobileMenuOpen(false);
                }}
                className={`py-2 text-left font-label text-label-lg ${
                  item.active ? 'text-primary' : 'text-on-surface-variant'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-sm border-t border-outline flex flex-col gap-sm">
              {firebaseUser && !emailVerified ? (
                <button
                  type="button"
                  onClick={() => {
                    navigate(pendingRole === 'teacher' ? '/teacher-portal' : '/portal');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-center py-2.5 rounded-[8px] border border-primary bg-primary-container text-primary font-label text-label-lg"
                >
                  Verify Email
                </button>
              ) : isSignedInVerified && activeRole ? (
                <button
                  type="button"
                  onClick={() => {
                    navigate(dashboardPathForRole(activeRole));
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-center py-2.5 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
                >
                  Open Dashboard
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/portal');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-center py-2.5 rounded-[8px] border border-outline-strong bg-surface text-on-surface font-label text-label-lg"
                  >
                    Student &amp; Parent Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/teacher-portal');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-center py-2.5 rounded-[8px] border border-outline-strong bg-surface text-on-surface font-label text-label-lg"
                  >
                    Teacher Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/admin-portal');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-center py-2.5 rounded-[8px] border border-outline-strong bg-surface text-on-surface font-label text-label-lg"
                  >
                    Admin Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/portal?tab=register');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-center py-2.5 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
                  >
                    Get Started
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* SECTION 1: HERO */}
        <section className="bg-surface border-b border-outline">
          <div className="max-w-7xl mx-auto px-md lg:px-xl py-2xl lg:py-3xl grid grid-cols-1 lg:grid-cols-12 gap-xl items-center">
            <div className="lg:col-span-6 flex flex-col gap-lg">
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-primary-container text-on-primary-container">
                <Icon name="verified" className="text-[16px] text-primary" />
                <span className="font-label text-label-md">
                  Classes 8–12 • CBSE, ICSE &amp; Karnataka State Board
                </span>
              </div>
              <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-navy text-balance">
                Find the Right Tutor. Build a Better Future.
              </h1>
              <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                Discover trusted teachers, explore tuition opportunities and track your learning journey with TuitionConnect.
              </p>
              <div className="flex flex-wrap items-center gap-md">
                <button
                  type="button"
                  onClick={() => navigate('/find-tuition')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change font-label text-label-lg"
                >
                  <Icon name="search" className="text-[18px]" />
                  <span>Find Tuition</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/teacher-portal?tab=register')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[8px] bg-surface text-primary border border-outline-strong hover:bg-primary-container transition-colors duration-state-change font-label text-label-lg"
                >
                  <span>Become a Teacher</span>
                </button>
              </div>
              <div className="pt-md border-t border-outline grid grid-cols-3 gap-md">
                <div>
                  <p className="font-headline text-headline-sm text-navy tabular-nums">100%</p>
                  <p className="font-body text-body-md text-secondary-text">Admin-Verified Tutors</p>
                </div>
                <div>
                  <p className="font-headline text-headline-sm text-navy tabular-nums">4 Modes</p>
                  <p className="font-body text-body-md text-secondary-text">Home, Centre &amp; Online</p>
                </div>
                <div>
                  <p className="font-headline text-headline-sm text-navy tabular-nums">Parent Sync</p>
                  <p className="font-body text-body-md text-secondary-text">Live Progress Tracking</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-primary-container border border-outline rounded-lg p-sm shadow-sm">
                <ResilientImage
                  src={STITCH_IMAGES.heroLearning}
                  alt="Student learning mathematics with an encouraging tutor"
                  fallbackTitle="Focused 1-on-1 & Small-Batch Learning"
                  className="w-full h-[360px] lg:h-[420px] object-cover rounded-md"
                />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: HOW IT WORKS */}
        <section id="how-it-works" className="py-2xl lg:py-3xl">
          <div className="max-w-7xl mx-auto px-md lg:px-xl">
            <div className="max-w-2xl mb-xl">
              <h2 className="font-headline text-headline-lg text-navy mb-2">How It Works</h2>
              <p className="font-body text-body-lg text-on-surface-variant">
                Three simple steps from finding the right teacher to tracking academic growth.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-lg items-stretch">
              {[
                {
                  icon: 'travel_explore',
                  title: 'Discover Tuition',
                  desc: 'Filter verified teachers by Class (8–12), Board (CBSE, ICSE, State), subject, locality, and monthly budget.',
                },
                {
                  icon: 'handshake',
                  title: 'Connect with Teachers',
                  desc: 'Compare up to three tutors side-by-side, request a free demo class, and confirm your tuition booking.',
                },
                {
                  icon: 'trending_up',
                  title: 'Learn and Track Progress',
                  desc: 'Attend classes, submit assignments, take MCQ tests, and share real-time progress reports with parents.',
                },
              ].map((step) => (
                <article
                  key={step.title}
                  className="bg-surface border border-outline rounded-md p-lg flex flex-col gap-md"
                >
                  <div className="w-11 h-11 rounded-[8px] bg-primary-container text-primary flex items-center justify-center">
                    <Icon name={step.icon} className="text-[24px]" />
                  </div>
                  <h3 className="font-headline text-headline-sm text-navy">{step.title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant">{step.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 3: TEACHING OPTIONS */}
        <section className="py-2xl bg-surface border-y border-outline">
          <div className="max-w-7xl mx-auto px-md lg:px-xl">
            <div className="max-w-2xl mb-xl">
              <h2 className="font-headline text-headline-lg text-navy mb-2">Teaching Options</h2>
              <p className="font-body text-body-lg text-on-surface-variant">
                Choose the learning format that fits your schedule and comfort.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg items-stretch">
              {[
                {
                  icon: 'home',
                  title: 'Home Tuition',
                  mode: 'Home Tuition',
                  desc: 'Personalized one-on-one coaching at your home.',
                },
                {
                  icon: 'apartment',
                  title: 'Tuition Centres',
                  mode: 'Tuition Centre',
                  desc: 'Structured small-batch classes in your locality.',
                },
                {
                  icon: 'videocam',
                  title: 'Live Online Classes',
                  mode: 'Live Online',
                  desc: 'Interactive live sessions from anywhere.',
                },
                {
                  icon: 'play_lesson',
                  title: 'Recorded Courses',
                  mode: 'Recorded Course',
                  desc: 'Self-paced chapter lessons and revision notes.',
                },
              ].map((opt) => (
                <button
                  key={opt.title}
                  type="button"
                  onClick={() => navigate(`/find-tuition?mode=${encodeURIComponent(opt.mode)}`)}
                  className="bg-background border border-outline rounded-md p-lg hover:border-primary hover:bg-primary-container transition-colors duration-state-change flex flex-col gap-sm text-left"
                >
                  <Icon name={opt.icon} className="text-[28px] text-primary" />
                  <h3 className="font-title text-title-md text-navy">{opt.title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: WHY TUITIONCONNECT */}
        <section id="why-tuitionconnect" className="py-2xl lg:py-3xl">
          <div className="max-w-7xl mx-auto px-md lg:px-xl">
            <div className="max-w-2xl mb-xl">
              <h2 className="font-headline text-headline-lg text-navy mb-2">Why TuitionConnect</h2>
              <p className="font-body text-body-lg text-on-surface-variant">
                Built for academic trust, transparent fees, and measurable student outcomes.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-lg">
              {[
                {
                  icon: 'verified_user',
                  tone: 'text-success',
                  title: 'Verified Teachers',
                  desc: 'Every qualification document is reviewed by administrators before approval.',
                },
                {
                  icon: 'manage_search',
                  tone: 'text-primary',
                  title: 'Easy Tuition Discovery',
                  desc: 'Smart matching filters by board, class, locality, and availability.',
                },
                {
                  icon: 'event_available',
                  tone: 'text-primary',
                  title: 'Demo Class Requests',
                  desc: 'Schedule a trial session to evaluate teaching style before enrolling.',
                },
                {
                  icon: 'family_restroom',
                  tone: 'text-primary',
                  title: 'Parent Progress Monitoring',
                  desc: 'Authorized parents track attendance, test marks, and teacher feedback.',
                },
                {
                  icon: 'currency_rupee',
                  tone: 'text-primary',
                  title: 'Transparent Fees',
                  desc: 'Clear monthly fee structures upfront with no hidden platform surprises.',
                },
                {
                  icon: 'assessment',
                  tone: 'text-primary',
                  title: 'Student Learning Reports',
                  desc: 'Downloadable printable academic reports for every subject and term.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="bg-surface border border-outline rounded-md p-lg flex items-start gap-md"
                >
                  <Icon name={item.icon} className={`text-[24px] shrink-0 ${item.tone}`} />
                  <div>
                    <h3 className="font-title text-title-md text-navy mb-1">{item.title}</h3>
                    <p className="font-body text-body-md text-on-surface-variant">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 5 & 6: POPULAR CLASSES & SUBJECTS */}
        <section className="py-2xl bg-surface border-y border-outline">
          <div className="max-w-7xl mx-auto px-md lg:px-xl flex flex-col gap-2xl">
            <div>
              <h2 className="font-headline text-headline-md text-navy mb-lg">Popular Classes</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-md">
                {[
                  { num: '8', label: 'Class 8', sub: 'Foundation' },
                  { num: '9', label: 'Class 9', sub: 'Pre-Board' },
                  { num: '10', label: 'Class 10', sub: 'Board Exams' },
                  { num: '11', label: 'Class 11', sub: 'PU / Senior Sec' },
                  { num: '12', label: 'Class 12', sub: 'Final Boards' },
                ].map((cls) => (
                  <button
                    key={cls.num}
                    type="button"
                    onClick={() => navigate(`/find-tuition?class=${cls.num}`)}
                    className="bg-background border border-outline rounded-md p-md hover:border-primary hover:bg-primary-container transition-colors duration-state-change text-left"
                  >
                    <p className="font-title text-title-md text-navy">{cls.label}</p>
                    <p className="font-body text-body-md text-secondary-text">{cls.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="font-headline text-headline-md text-navy mb-lg">Subjects Covered</h2>
              <div className="flex flex-wrap gap-sm">
                {taxonomy.subjects.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => navigate(`/find-tuition?subject=${encodeURIComponent(sub)}`)}
                    className="px-4 py-2 rounded-full border border-outline bg-background text-navy hover:border-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change"
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 7: FEATURED TEACHERS */}
        <section className="py-2xl lg:py-3xl">
          <div className="max-w-7xl mx-auto px-md lg:px-xl">
            <div className="flex flex-wrap items-end justify-between gap-md mb-xl">
              <div>
                <h2 className="font-headline text-headline-lg text-navy mb-2">Featured Teachers</h2>
                <p className="font-body text-body-md text-secondary-text">
                  Sample demonstration profiles of verified educators across Karnataka.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/find-tuition')}
                className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline"
              >
                <span>Browse All Teachers</span>
                <Icon name="arrow_forward" className="text-[18px]" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-lg items-stretch">
              {featuredTeachers.map((teacher) => {
                const isVerified = teacher.verificationStatus === 'Verified';
                return (
                  <article
                    key={teacher.id}
                    className="bg-surface border border-outline rounded-md p-lg shadow-sm flex flex-col justify-between gap-md"
                  >
                    <div className="flex flex-col gap-md">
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
                              {teacher.qualification} • {teacher.experienceYears} yrs
                            </p>
                          </div>
                        </button>
                        <StatusBadge
                          label={isVerified ? 'Verified' : 'Verification Pending'}
                          {...toneForStatus(isVerified ? 'Verified' : 'Verification Pending')}
                        />
                      </div>
                      <div className="flex flex-col gap-1.5 text-body-md text-on-surface-variant">
                        <p>
                          <strong className="text-navy">Subjects:</strong> {teacher.subjects.join(', ')}
                        </p>
                        <p>
                          <strong className="text-navy">Classes:</strong> {teacher.classes.join(', ')} (
                          {teacher.boards.map((b) => (b === 'Karnataka State Board' ? 'State' : b)).join(', ')})
                        </p>
                        <p>
                          <strong className="text-navy">Location:</strong> {teacher.city} •{' '}
                          {teacher.centreName ? teacher.centreName : teacher.modes.join(' & ')}
                        </p>
                      </div>
                    </div>
                    <div className="pt-md border-t border-outline flex items-center justify-between gap-md">
                      <div>
                        <p className="font-title text-title-md text-navy tabular-nums">
                          {formatRupees(teacher.monthlyFee)}/month
                        </p>
                        <p className="font-label text-label-md text-secondary-text tabular-nums">
                          ★ {teacher.rating.toFixed(1)} ({teacher.reviewCount} reviews)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDemoTeacher(teacher)}
                        className="px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors duration-state-change whitespace-nowrap"
                      >
                        Request Demo
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 8: CALL TO ACTION */}
        <section className="py-2xl bg-navy text-on-navy">
          <div className="max-w-7xl mx-auto px-md lg:px-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-lg">
            <div>
              <h2 className="font-headline text-headline-lg text-on-navy mb-2">
                Your Learning Journey Starts Here.
              </h2>
              <p className="font-body text-body-lg text-primary-container">
                Join thousands of students, parents, and verified educators on TuitionConnect.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-md shrink-0">
              <button
                type="button"
                onClick={() => navigate('/portal?tab=register')}
                className="px-6 py-3 rounded-[8px] bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors duration-state-change"
              >
                Join as Student
              </button>
              <button
                type="button"
                onClick={() => navigate('/teacher-portal?tab=register')}
                className="px-6 py-3 rounded-[8px] bg-surface text-navy hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change"
              >
                Join as Teacher
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* SECTION 9: FOOTER */}
      <footer id="footer" className="bg-surface border-t border-outline py-xl">
        <div className="max-w-7xl mx-auto px-md lg:px-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-lg">
          <div>
            <p className="font-title text-title-md text-navy">TuitionConnect</p>
            <p className="font-body text-body-md text-secondary-text">
              Discover. Connect. Teach. Grow. • Demonstration Platform
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-lg font-body text-body-md text-on-surface-variant">
            <button type="button" onClick={() => navigate('/home#why-tuitionconnect')} className="hover:text-primary">
              About
            </button>
            <button type="button" onClick={() => setContactOpen(true)} className="hover:text-primary">
              Contact
            </button>
            <button type="button" onClick={() => setInfoKey('privacy')} className="hover:text-primary">
              Privacy Policy
            </button>
            <button type="button" onClick={() => setInfoKey('terms')} className="hover:text-primary">
              Terms and Conditions
            </button>
            <button type="button" onClick={() => setInfoKey('help')} className="hover:text-primary">
              Help Centre
            </button>
            <button
              type="button"
              onClick={() => navigate('/portal')}
              className="hover:text-primary font-medium text-navy"
            >
              Student / Parent Portal
            </button>
            <button
              type="button"
              onClick={() => navigate('/teacher-portal')}
              className="hover:text-primary text-on-surface-variant"
            >
              Teacher Portal
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin-portal')}
              className="hover:text-primary text-secondary-text"
            >
              Admin Portal
            </button>
          </div>
        </div>
      </footer>

      <DemoBookingModal teacher={demoTeacher} type="demo" onClose={() => setDemoTeacher(null)} />

      <Modal
        open={Boolean(infoKey)}
        onClose={() => setInfoKey(null)}
        title={infoKey ? INFO_MODALS[infoKey].title : ''}
      >
        <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
          {infoKey ? INFO_MODALS[infoKey].body : ''}
        </p>
        <div className="flex justify-end pt-sm">
          <button
            type="button"
            onClick={() => setInfoKey(null)}
            className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
          >
            Close
          </button>
        </div>
      </Modal>

      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title="Contact TuitionConnect"
        subtitle="Send an inquiry to our academic support team."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            toast('success', 'Message received', 'Our team will reply to your email within 1 business day.');
            setContactForm({ name: '', email: '', message: '' });
            setContactOpen(false);
          }}
          className="flex flex-col gap-md"
        >
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Full Name</span>
            <input
              type="text"
              required
              value={contactForm.name}
              onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              placeholder="Your name"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Email Address</span>
            <input
              type="email"
              required
              value={contactForm.email}
              onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              placeholder="you@example.com"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-navy">Message</span>
            <textarea
              rows={3}
              required
              value={contactForm.message}
              onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
              className="rounded-[8px] border border-outline-strong bg-surface text-body-md"
              placeholder="How can we help?"
            />
          </label>
          <div className="flex justify-end gap-sm">
            <button
              type="button"
              onClick={() => setContactOpen(false)}
              className="px-4 py-2 rounded-[8px] border border-outline-strong text-navy font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-label-lg"
            >
              Send Message
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
