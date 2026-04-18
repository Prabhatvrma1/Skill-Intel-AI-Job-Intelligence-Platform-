import React, { useState } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import './SkillDemand.css';

const TRAJECTORY_DATA = [
  { month: 'May', Python: 8200, Docker: 5100, Kubernetes: 3300, AWS: 7100, TypeScript: 4200 },
  { month: 'Jun', Python: 8900, Docker: 5600, Kubernetes: 3800, AWS: 7600, TypeScript: 4900 },
  { month: 'Jul', Python: 9400, Docker: 6200, Kubernetes: 4400, AWS: 8100, TypeScript: 5700 },
  { month: 'Aug', Python: 10100, Docker: 7000, Kubernetes: 5100, AWS: 8900, TypeScript: 6400 },
  { month: 'Sep', Python: 11200, Docker: 7800, Kubernetes: 5900, AWS: 9400, TypeScript: 7100 },
  { month: 'Oct', Python: 12400, Docker: 8600, Kubernetes: 6800, AWS: 10100, TypeScript: 8000 },
  { month: 'Nov', Python: 13800, Docker: 9500, Kubernetes: 7900, AWS: 11200, TypeScript: 8900 },
  { month: 'Dec', Python: 14900, Docker: 10400, Kubernetes: 8900, AWS: 12100, TypeScript: 9800 },
  { month: 'Jan', Python: 16100, Docker: 11500, Kubernetes: 10100, AWS: 13400, TypeScript: 11200 },
  { month: 'Feb', Python: 17600, Docker: 12600, Kubernetes: 11500, AWS: 14800, TypeScript: 12400 },
  { month: 'Mar', Python: 19200, Docker: 13900, Kubernetes: 13200, AWS: 16100, TypeScript: 13600 },
  { month: 'Apr', Python: 20800, Docker: 15200, Kubernetes: 15600, AWS: 17600, TypeScript: 15100 },
];

const TOP_SKILLS = [
  { rank: 1,  skill: 'Python',         demand: 20800, growth: '+12.5%', salary: '₹18L',  trend: 'up'   },
  { rank: 2,  skill: 'AWS',            demand: 17600, growth: '+9.2%',  salary: '₹22L',  trend: 'up'   },
  { rank: 3,  skill: 'JavaScript',     demand: 16400, growth: '+3.1%',  salary: '₹14L',  trend: 'up'   },
  { rank: 4,  skill: 'Docker',         demand: 15200, growth: '+9.8%',  salary: '₹16L',  trend: 'up'   },
  { rank: 5,  skill: 'Kubernetes',     demand: 15600, growth: '+18.5%', salary: '₹24L',  trend: 'up'   },
  { rank: 6,  skill: 'TypeScript',     demand: 15100, growth: '+11.4%', salary: '₹15L',  trend: 'up'   },
  { rank: 7,  skill: 'React',          demand: 14200, growth: '+3.2%',  salary: '₹13L',  trend: 'up'   },
  { rank: 8,  skill: 'Terraform',      demand: 11800, growth: '+14.7%', salary: '₹20L',  trend: 'up'   },
  { rank: 9,  skill: 'Machine Learning', demand: 10400, growth: '+22.1%', salary: '₹28L', trend: 'up' },
  { rank: 10, skill: 'Go',             demand: 9200,  growth: '+11.3%', salary: '₹18L',  trend: 'up'   },
];

const LINES = [
  { key: 'Python',     color: '#c3c0ff' },
  { key: 'Docker',     color: '#4cd7f6' },
  { key: 'Kubernetes', color: '#4edea3' },
  { key: 'AWS',        color: '#f59e0b' },
  { key: 'TypeScript', color: '#fb7185' },
];

export default function SkillDemand() {
  const [selectedSkill, setSelectedSkill] = useState(null);

  return (
    <div className="fade-up">
      <header className="page-header">
        <h1>Skill Demand</h1>
        <p>Real-time analysis of technical competencies across the digital landscape.</p>
      </header>

      {/* Trajectory Chart */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <h2 className="card-title">Trending Skills Trajectory</h2>
        <p style={{ fontSize: '0.8rem', color: 'var(--color-on-surface-variant)', marginBottom: 'var(--space-5)', marginTop: '-8px' }}>
          12-month growth comparison across major domains
        </p>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={TRAJECTORY_DATA} margin={{ top: 8, right: 16, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(70,69,85,0.3)" vertical={false} />
            <XAxis dataKey="month" tick={{ fill: 'var(--color-on-surface-variant)', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'var(--color-on-surface-variant)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
            <Tooltip
              contentStyle={{ background: 'var(--color-surface-container-highest)', border: 'none', borderRadius: '12px', color: 'var(--color-on-surface)' }}
              labelStyle={{ color: 'var(--color-on-surface-variant)', fontSize: '0.75rem' }}
            />
            <Legend iconType="circle" wrapperStyle={{ paddingTop: '16px', fontSize: '0.75rem' }} />
            {LINES.map(({ key, color }) => (
              <Line key={key} type="monotone" dataKey={key} stroke={color} strokeWidth={2} dot={false}
                activeDot={{ r: 4 }} opacity={selectedSkill && selectedSkill !== key ? 0.2 : 1}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Heatmap + Table */}
      <div className="grid-2">
        {/* Heatmap */}
        <div className="card">
          <h2 className="card-title">Demand Heatmap</h2>
          <div className="heatmap">
            {TOP_SKILLS.map(s => (
              <div
                key={s.skill}
                className={`heatmap__cell ${selectedSkill === s.skill ? 'heatmap__cell--active' : ''}`}
                style={{ '--intensity': Math.min(s.demand / 22000, 1) }}
                onClick={() => setSelectedSkill(p => p === s.skill ? null : s.skill)}
                title={`${s.skill}: ${s.demand.toLocaleString()} jobs`}
              >
                <span className="heatmap__skill">{s.skill}</span>
                <span className="heatmap__count">{(s.demand / 1000).toFixed(0)}k</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Skills Table */}
        <div className="card">
          <h2 className="card-title">Top Skills Breakdown</h2>
          <p style={{ fontSize: '0.75rem', color: 'var(--color-on-surface-variant)', marginBottom: 'var(--space-4)', marginTop: '-8px' }}>
            Detailed metrics for top 10 demanded skills
          </p>
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Skill</th>
                <th>Demand</th>
                <th>Growth</th>
                <th>Avg Salary</th>
              </tr>
            </thead>
            <tbody>
              {TOP_SKILLS.map(s => (
                <tr key={s.skill}>
                  <td style={{ color: 'var(--color-outline)', fontSize: '0.7rem', fontWeight: 700 }}>{String(s.rank).padStart(2, '0')}</td>
                  <td>
                    <span className="chip chip-primary">{s.skill}</span>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--color-on-surface-variant)' }}>{s.demand.toLocaleString()}</td>
                  <td style={{ color: 'var(--color-tertiary)', fontWeight: 600, fontSize: '0.8rem' }}>{s.growth}</td>
                  <td style={{ color: 'var(--color-secondary)', fontWeight: 600, fontSize: '0.8rem' }}>{s.salary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
