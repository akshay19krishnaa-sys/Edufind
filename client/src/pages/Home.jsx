import { useState, useCallback, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import heroImage from "../assets/hero-learning.jpg";
import campusBg from "../assets/hero-campus-building.jpg";
import "../styles/Home.css";

const STEPS = [
  {
    emoji: "🔍",
    title: "Discover Institutes",
    description:
      "Browse accredited training institutes by course offerings, verified location, and instructional format.",
  },
  {
    emoji: "⚖️",
    title: "Compare Courses & Fees",
    description:
      "Review programs side by side so you can evaluate tuition, duration, and curriculum credentials with clarity.",
  },
  {
    emoji: "🎓",
    title: "Apply or Enroll",
    description:
      "Submit your admission application directly or complete course enrollment with real-time tracking.",
  },
];

const BENEFITS = [
  {
    emoji: "✅",
    title: "Verified Institute Profiles",
    description:
      "Transparent, structured profiles allowing students to review accredited training providers with confidence.",
  },
  {
    emoji: "📊",
    title: "Tuition & Fee Transparency",
    description:
      "Inspect estimated tuition, payment schedules, and duration before committing to any learning track.",
  },
  {
    emoji: "💻",
    title: "Flexible Learning Formats",
    description:
      "Explore institutes offering online distance programs, on-campus bootcamps, and hybrid schedules.",
  },
  {
    emoji: "⚡",
    title: "Streamlined Applications",
    description:
      "A fast, modern admission process from initial inquiry to enrollment verification in one unified dashboard.",
  },
];

const PLATFORM_PILLARS = [
  { icon: "🏛️", title: "Verified Institutes", desc: "Vetted training centers & partner profiles" },
  { icon: "⚖️", title: "Transparent Pricing", desc: "Side-by-side fee and duration comparisons" },
  { icon: "🎓", title: "Direct Admissions", desc: "Real-time application status tracking" },
  { icon: "🔒", title: "Integrated Checkout", desc: "Instant enrollment via test & live gateway" },
];

function Home() {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const isReducedMotion = useRef(false);

  useEffect(() => {
    isReducedMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const handleMouseMove = useCallback((e) => {
    // Disable on reduced motion or smaller screens (tablets/mobile)
    if (isReducedMotion.current || window.innerWidth < 1024) return;
    const { clientX, clientY, currentTarget } = e;
    const rect = currentTarget.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width - 0.5;
    const y = (clientY - rect.top) / rect.height - 0.5;
    // Bounded subtle parallax: max ~6-8px movement
    setParallax({
      x: Math.round(-x * 14),
      y: Math.round(-y * 12),
    });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setParallax({ x: 0, y: 0 });
  }, []);

  return (
    <div className="home-page">
      {/* ══════════ HERO SECTION ══════════ */}
      <section
        className="hero-section"
        aria-labelledby="hero-heading"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* Parallax Background Layer with Brand Gradient Overlay */}
        <div
          className="hero-parallax-bg"
          style={{
            transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(1.05)`,
          }}
          aria-hidden="true"
        >
          <img
            src={campusBg}
            alt=""
            className="hero-bg-photo"
            loading="eager"
          />
          <div className="hero-bg-overlay" />
        </div>

        <div className="hero-container">
          <div className="hero-content">
            <div className="hero-eyebrow-wrap">
              <span className="section-eyebrow">
                <span>✦</span> Your Learning Journey Starts Here
              </span>
            </div>

            <h1 id="hero-heading" className="hero-title">
              Find the Right Institute{" "}
              <span className="hero-title-accent">for Your Future</span>
            </h1>

            <p className="hero-description">
              EduFind helps students discover, compare, and choose training
              institutes based on courses, fees, location, and learning
              opportunities — all in one place.
            </p>

            <div className="hero-actions">
              <Link to="/institutes" className="btn-primary">
                Explore Institutes
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </Link>
              <Link to="/courses" className="btn-secondary">
                Browse Online Courses
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </Link>
            </div>

            <div className="hero-trust-line">
              <span className="hero-trust-pill">
                <span>🔒</span> Verified Institutes
              </span>
              <span className="hero-trust-pill">
                <span>⚡</span> Instant Access
              </span>
              <span className="hero-trust-pill">
                <span>⭐</span> Student Reviews
              </span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-visual-frame">
              <img
                src={heroImage}
                alt="Students collaborating in a modern learning workspace"
                className="hero-image"
                width={900}
                height={1100}
                loading="eager"
              />
            </div>

            <div className="hero-float-card hero-float-card--top" aria-hidden="true">
              <span className="hero-float-dot hero-float-dot--teal" />
              <div>
                <p className="hero-float-title">Compare Programs</p>
                <p className="hero-float-meta">Fees · Duration · Format</p>
              </div>
            </div>

            <div className="hero-float-card hero-float-card--bottom" aria-hidden="true">
              <span className="hero-float-dot hero-float-dot--accent" />
              <div>
                <p className="hero-float-title">Verified Institutes</p>
                <p className="hero-float-meta">Curriculum & Accreditation</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════ PLATFORM HIGHLIGHTS RIBBON ══════════ */}
      <section className="platform-highlights" aria-label="Platform Highlights">
        <div className="highlights-container">
          {PLATFORM_PILLARS.map((pillar) => (
            <div key={pillar.title} className="highlight-item">
              <div className="highlight-icon" aria-hidden="true">
                {pillar.icon}
              </div>
              <div className="highlight-body">
                <h3 className="highlight-title">{pillar.title}</h3>
                <p className="highlight-desc">{pillar.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════ HOW IT WORKS ══════════ */}
      <section
        id="how-it-works"
        className="how-it-works-section"
        aria-labelledby="how-heading"
      >
        <div className="home-container">
          <div className="section-header text-center">
            <span className="section-eyebrow">Simple Process</span>
            <h2 id="how-heading" className="section-title">
              How EduFind Works
            </h2>
            <p className="section-description">
              Three clear steps from discovery to enrollment.
            </p>
          </div>

          <div className="steps-grid">
            {STEPS.map((step, index) => (
              <article key={step.title} className="step-card">
                <div className="step-badge-wrap">
                  <span className="step-number" aria-hidden="true">
                    {index + 1}
                  </span>
                </div>
                <div className="step-icon-wrap" aria-hidden="true">
                  {step.emoji}
                </div>
                <h3 className="step-title">{step.title}</h3>
                <p className="step-description">{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════ BENEFITS SECTION ══════════ */}
      <section
        className="benefits-section"
        aria-labelledby="benefits-heading"
      >
        <div className="home-container">
          <div className="section-header text-center">
            <span className="section-eyebrow">Why EduFind</span>
            <h2 id="benefits-heading" className="section-title">
              Built for Clearer Institute Decisions
            </h2>
            <p className="section-description">
              A focused platform for students exploring specialized training institutes, certifications, and career skills.
            </p>
          </div>

          <div className="benefits-grid">
            {BENEFITS.map((benefit) => (
              <article key={benefit.title} className="benefit-card">
                <div className="benefit-icon" aria-hidden="true">
                  {benefit.emoji}
                </div>
                <h3 className="benefit-title">{benefit.title}</h3>
                <p className="benefit-description">{benefit.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════ FINAL CTA ══════════ */}
      <section className="cta-section" aria-labelledby="cta-heading">
        <div className="cta-container">
          <div className="cta-content">
            <h2 id="cta-heading" className="cta-title">
              Ready to find your next program?
            </h2>
            <p className="cta-description">
              Explore institutes and online courses that match your career goals — then compare options with total confidence.
            </p>
            <div className="cta-actions">
              <Link to="/institutes" className="btn-cta-accent">
                Explore Institutes
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </Link>
              <Link to="/courses" className="btn-cta-ghost">
                Browse Online Courses
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════ INSTITUTE INVITE ══════════ */}
      <section
        className="institute-invite-section"
        aria-labelledby="institute-invite-heading"
      >
        <div className="home-container">
          <div className="institute-invite-box">
            <span className="section-eyebrow">For Institute Partners</span>
            <h2 id="institute-invite-heading" className="section-title">
              Are you a Training Institute?
            </h2>
            <p className="section-description">
              Join EduFind to showcase your campus, publish courses, manage student admissions, and connect with prospective learners.
            </p>
            <div className="institute-invite-actions">
              <Link to="/institute/register" className="btn-institute-invite">
                Register Your Institute →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════ FOOTER ══════════ */}
      <footer className="home-footer">
        <div className="footer-container">
          <Link to="/" className="brand-mark" aria-label="EduFind Home">
            <img
              src="/images/edufind-logo-clean.png"
              alt="EduFind"
              className="footer-logo"
            />
          </Link>

          <p className="footer-copyright">
            © {new Date().getFullYear()} EduFind · Discover · Compare · Choose with Confidence
          </p>

          <div className="footer-links">
            <Link to="/institutes" className="footer-link">Institutes</Link>
            <Link to="/courses" className="footer-link">Courses</Link>
            <Link to="/compare" className="footer-link">Compare</Link>
            <Link to="/institute/register" className="footer-link">For Institutes</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;
