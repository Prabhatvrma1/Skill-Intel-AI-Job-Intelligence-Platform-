import React, { useState } from 'react';
import './Recommendations.css';

const SKILL_RECOMMENDATIONS = [
  { skill: 'Docker',     priority: 'HIGH',   demand: '15.2k', growth: '+9.8%',  reason: 'Highly requested for Cloud Engineer roles in your target market.', icon: 'inventory_2' },
  { skill: 'Kubernetes', priority: 'HIGH',   demand: '15.6k', growth: '+18.5%', reason: 'Increasing demand in infrastructure automation pipelines.', icon: 'hub' },
  { skill: 'Terraform',  priority: 'HIGH',   demand: '11.8k', growth: '+14.7%', reason: 'Core requirement for 65% of DevOps and Cloud roles.', icon: 'construction' },
  { skill: 'Go',         priority: 'MEDIUM', demand: '9.2k',  growth: '+11.3%', reason: 'Growing rapidly in microservices and systems programming.', icon: 'speed' },
  { skill: 'TypeScript', priority: 'MEDIUM', demand: '15.1k', growth: '+11.4%', reason: 'High adoption across frontend and backend Node.js teams.', icon: 'code' },
];

const SAVED_JOBS = [
  { title: 'Sr. Cloud Architect', company: 'Nebula Systems',  location: 'Remote',   match: 88 },
  { title: 'DevOps Engineer',     company: 'Quantum Data',    location: 'NYC',      match: 82 },
  { title: 'Platform Engineer',   company: 'AeroTech',        location: 'Hybrid',   match: 75 },
];

const PRIORITY_COLORS = {
  HIGH: { bg: 'rgba(78,222,163,0.12)', text: 'var(--color-tertiary)' },
  MEDIUM: { bg: 'rgba(76,215,246,0.12)', text: 'var(--color-secondary)' },
  LOW: { bg: 'rgba(195,192,255,0.1)', text: 'var(--color-primary)' },
};

export default function Recommendations() {
  const [dismissed, setDismissed] = useState(new Set());

  const active = SKILL_RECOMMENDATIONS.filter(r => !dismissed.has(r.skill));

  return (
    <div className="fade-up">
      <header className="page-header">
        <h1>Recommendations</h1>
        <p>Curated skill recommendations and opportunities based on your target trajectory.</p>
      </header>

      <div className="grid-main-aside">
        {/* Left — Skill Acquisition */}
        <div>
          <h2 className="section-title">Skill Acquisition</h2>
          <div className="rec-list">
            {active.map(item => {
              const colors = PRIORITY_COLORS[item.priority];
              return (
                <div key={item.skill} className="rec-card">
                  <div className="rec-card__header">
                    <div className="rec-card__icon">
                      <span className="material-symbols-rounded">{item.icon}</span>
                    </div>
                    <div className="rec-card__info">
                      <h3 className="rec-card__skill">{item.skill}</h3>
                      <p className="rec-card__reason">{item.reason}</p>
                    </div>
                    <div className="rec-card__meta">
                      <span className="chip" style={{ background: colors.bg, color: colors.text }}>
                        {item.priority}
                      </span>
                    </div>
                  </div>
                  <div className="rec-card__footer">
                    <div className="rec-card__stat">
                      <span className="rec-card__stat-label">Market demand</span>
                      <span className="rec-card__stat-value">{item.demand} jobs</span>
                    </div>
                    <div className="rec-card__stat">
                      <span className="rec-card__stat-label">Growth rate</span>
                      <span className="rec-card__stat-value" style={{ color: 'var(--color-tertiary)' }}>{item.growth}</span>
                    </div>
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 'var(--space-2)' }}>
                      <a
                        href={`https://roadmap.sh/${item.skill.toLowerCase()}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary"
                        style={{ padding: 'var(--space-2) var(--space-4)', fontSize: '0.75rem' }}
                      >
                        <span className="material-symbols-rounded" style={{ fontSize: 14 }}>open_in_new</span>
                        View Learning Path
                      </a>
                      <button
                        className="btn btn-ghost"
                        style={{ padding: 'var(--space-2)', fontSize: '0.75rem' }}
                        onClick={() => setDismissed(d => new Set([...d, item.skill]))}
                        title="Dismiss"
                      >
                        <span className="material-symbols-rounded" style={{ fontSize: 16 }}>close</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Readiness Check */}
          <div className="readiness-check">
            <div className="readiness-check__content">
              <span className="material-symbols-rounded" style={{ fontSize: 32, color: 'var(--color-secondary)' }}>psychology</span>
              <div>
                <h3>Readiness Check</h3>
                <p>Take a quick assessment to recalibrate your match scores.</p>
              </div>
            </div>
            <button className="btn btn-secondary">Start Assessment</button>
          </div>
        </div>

        {/* Right — Saved Watchlist */}
        <div>
          <div className="card">
            <h2 className="card-title">Saved Watchlist</h2>
            <div className="watchlist">
              {SAVED_JOBS.map(job => (
                <div key={job.title} className="watchlist__item">
                  <div className="watchlist__header">
                    <div>
                      <p className="watchlist__title">{job.title}</p>
                      <p className="watchlist__company">{job.company} · {job.location}</p>
                    </div>
                    <button className="btn btn-ghost" style={{ padding: 'var(--space-2)' }}>
                      <span className="material-symbols-rounded" style={{ fontSize: 18 }}>open_in_new</span>
                    </button>
                  </div>
                  <div className="watchlist__match">
                    <div className="watchlist__match-bar">
                      <div className="watchlist__match-fill" style={{ width: `${job.match}%` }} />
                    </div>
                    <span className="watchlist__match-score">{job.match}% match</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
