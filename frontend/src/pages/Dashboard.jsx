import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import './Dashboard.css';

// ─── Mock data (replaced by real API in Phase 2) ─────────────────────────────
const JOB_VOLUME_DATA = [
  { month: 'Oct', jobs: 18400 }, { month: 'Nov', jobs: 22100 }, { month: 'Dec', jobs: 19800 },
  { month: 'Jan', jobs: 26500 }, { month: 'Feb', jobs: 31200 }, { month: 'Mar', jobs: 28900 },
  { month: 'Apr', jobs: 35600 },
];

const IN_DEMAND_ROLES = [
  { role: 'AI Engineer',        count: '142k', growth: '+24%' },
  { role: 'Cloud Architect',    count: '98k',  growth: '+18%' },
  { role: 'Data Scientist',     count: '85k',  growth: '+15%' },
  { role: 'DevOps Engineer',    count: '76k',  growth: '+12%' },
  { role: 'Full Stack Dev',     count: '64k',  growth: '+9%'  },
];

const INTEL_FEED = [
  { icon: 'trending_up', color: 'var(--color-tertiary)',   title: 'Python surge',      body: 'Demand up 15% in FinTech sector this month.' },
  { icon: 'add_circle',  color: 'var(--color-secondary)', title: 'New Roles',          body: '200+ Cloud Architect roles posted in last 24h.' },
  { icon: 'location_on', color: 'var(--color-primary)',   title: 'Location Alert',     body: 'High demand detected in Bangalore & Hyderabad.' },
  { icon: 'school',      color: 'var(--color-tertiary)',   title: 'Rust rising',        body: 'Systems programming roles up 25% month-over-month.' },
];

// ─── Custom Tooltip ───────────────────────────────────────────────────────────
function CustomTooltip({ active, payload, label }) {
  if (active && payload?.length) {
    return (
      <div className="chart-tooltip">
        <p className="chart-tooltip__label">{label}</p>
        <p className="chart-tooltip__value">{payload[0].value.toLocaleString()} jobs</p>
      </div>
    );
  }
  return null;
}

export default function Dashboard() {
  const { token, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalJobs: '...', topSkill: '...', salaryGrowth: '+12%', matchScore: '87%' });
  const [trendingSkills, setTrendingSkills] = useState([]);

  useEffect(() => {
    async function loadData() {
      if (authLoading) return; // wait for context to finish
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const [jobsRes, skillsRes] = await Promise.all([
          fetch('http://localhost:4000/api/jobs', { headers: { Authorization: `Bearer ${token}` }}),
          fetch('http://localhost:4000/api/skills/trending?limit=5', { headers: { Authorization: `Bearer ${token}` }})
        ]);
        const jobsData = await jobsRes.json();
        const skillsData = await skillsRes.json();

        setStats({
          totalJobs: jobsData.data?.pagination?.total ? jobsData.data.pagination.total.toString() : '0',
          topSkill: skillsData.data?.skills?.[0] ? skillsData.data.skills[0].skillName : 'N/A',
          salaryGrowth: '+14%', // AI logic in Phase 3
          matchScore: '82%',    // Resume Match logic in Phase 2
        });
        
        if (skillsData.data?.skills) {
          setTrendingSkills(skillsData.data.skills);
        }
      } catch (err) {
        console.error('Failed to load dashboard intel', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [token, authLoading]);

  if (loading || authLoading) return (
    <div className="page-loading">
      <div className="spinner" />
      <p>Loading intelligence feed...</p>
    </div>
  );

  return (
    <div className="fade-up">
      {/* Page Header */}
      <header className="page-header">
        <h1>Dashboard</h1>
        <p>Real-time pulse of the global job market.</p>
      </header>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <p className="kpi-label">Total Jobs Analyzed</p>
          <p className="kpi-value">{stats.totalJobs}</p>
          <span className="kpi-badge">↑ Live</span>
        </div>
        <div className="kpi-card">
          <p className="kpi-label">Top Trending Skill</p>
          <p className="kpi-value" style={{ fontSize: '1.8rem' }}>{stats.topSkill}</p>
          <span className="kpi-badge">↑ 8.5%/mo</span>
        </div>
        <div className="kpi-card">
          <p className="kpi-label">Avg Salary Growth</p>
          <p className="kpi-value">{stats.salaryGrowth}</p>
          <span className="kpi-badge">YoY</span>
        </div>
        <div className="kpi-card">
          <p className="kpi-label">Your Match Score</p>
          <p className="kpi-value">{stats.matchScore}</p>
          <span className="kpi-badge">↑ Good</span>
        </div>
      </div>

      {/* Main content grid */}
      <div className="grid-main-aside">
        {/* Left — Charts */}
        <div>
          {/* Job Volume Chart */}
          <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
            <h2 className="card-title">Job Posting Volume</h2>
            <p className="dashboard-subtitle">Active tech roles over time</p>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={JOB_VOLUME_DATA} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="jobGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(70,69,85,0.3)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: 'var(--color-on-surface-variant)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--color-on-surface-variant)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="jobs" stroke="#4f46e5" strokeWidth={2} fill="url(#jobGrad)" dot={false} activeDot={{ r: 5, fill: '#4f46e5' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Most In-Demand Roles */}
          <div className="card">
            <h2 className="card-title">Live Top Skills</h2>
            <div className="roles-list">
              {trendingSkills.length > 0 ? trendingSkills.map((item, idx) => (
                <div key={idx} className="roles-list__item">
                  <div className="roles-list__rank">{String(idx + 1).padStart(2, '0')}</div>
                  <div className="roles-list__name">{item.skillName}</div>
                  <div className="roles-list__count">{item.demandCount.toLocaleString()} job hits</div>
                  <div className="roles-list__growth" style={{ color: item.growthRate >= 0 ? 'var(--color-tertiary)' : 'var(--color-error)' }}>
                    {item.growthRate > 0 ? '+' : ''}{item.growthRate}%
                  </div>
                </div>
              )) : IN_DEMAND_ROLES.map((item, idx) => (
                <div key={idx} className="roles-list__item">
                  <div className="roles-list__rank">{String(idx + 1).padStart(2, '0')}</div>
                  <div className="roles-list__name">{item.role}</div>
                  <div className="roles-list__count">{item.count} open roles</div>
                  <div className="roles-list__growth">{item.growth}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right — Intel Feed */}
        <div>
          <div className="card intel-feed">
            <h2 className="card-title">Intel Feed</h2>
            <div className="intel-feed__list">
              {INTEL_FEED.map((item, idx) => (
                <div key={idx} className="intel-feed__item">
                  <div className="intel-feed__icon" style={{ color: item.color }}>
                    <span className="material-symbols-rounded">{item.icon}</span>
                  </div>
                  <div>
                    <p className="intel-feed__title">{item.title}</p>
                    <p className="intel-feed__body">{item.body}</p>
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
