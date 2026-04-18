import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, ReferenceLine,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import './Analytics.css';

const SKILLS_TO_FORECAST = ['Python', 'Kubernetes', 'TypeScript', 'Terraform', 'Machine Learning'];

const TREND_COLORS = {
  rising:   { bg: 'rgba(78,222,163,0.12)', text: 'var(--color-tertiary)',   icon: 'trending_up' },
  stable:   { bg: 'rgba(76,215,246,0.12)', text: 'var(--color-secondary)',  icon: 'trending_flat' },
  declining:{ bg: 'rgba(255,99,132,0.12)', text: '#ff6384',                 icon: 'trending_down' },
};

function ForecastCard({ skill, token }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    fetch(`http://localhost:4000/api/ml/forecast/${skill}?months=6`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(res => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [skill, token]);

  const colors = data ? TREND_COLORS[data.trend] || TREND_COLORS.stable : TREND_COLORS.stable;

  return (
    <div className="forecast-card">
      <div className="forecast-card__header">
        <span className="material-symbols-rounded" style={{ color: colors.text }}>{colors.icon}</span>
        <div>
          <h3 className="forecast-card__title">{skill}</h3>
          {data && (
            <span className="chip" style={{ background: colors.bg, color: colors.text, fontSize: '0.65rem' }}>
              {data.trend.toUpperCase()} · {data.monthly_growth_pct > 0 ? '+' : ''}{data.monthly_growth_pct?.toFixed(1)}%/mo
            </span>
          )}
        </div>
        {data?.source === 'trained_model' && (
          <span className="chip chip-primary" style={{ fontSize: '0.6rem', marginLeft: 'auto' }}>ML Model</span>
        )}
      </div>

      {loading ? (
        <div className="forecast-card__loading"><div className="spinner" /></div>
      ) : data ? (
        <>
          <ResponsiveContainer width="100%" height={100}>
            <AreaChart data={data.forecast} margin={{ top: 4, right: 4, left: -36, bottom: 0 }}>
              <defs>
                <linearGradient id={`grad-${skill}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.text} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={colors.text} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" tick={{ fontSize: 9, fill: 'var(--color-outline)' }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip
                contentStyle={{ background: 'var(--color-surface-container-highest)', border: 'none', borderRadius: '8px', fontSize: '0.7rem' }}
                formatter={v => [v.toLocaleString(), 'Predicted demand']}
              />
              <Area type="monotone" dataKey="predicted_demand" stroke={colors.text} strokeWidth={1.5}
                fill={`url(#grad-${skill})`} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
          <p className="forecast-card__summary">{data.summary}</p>
        </>
      ) : (
        <p className="forecast-card__summary" style={{ color: 'var(--color-outline)' }}>Forecast unavailable</p>
      )}
    </div>
  );
}

function SalaryWidget({ token }) {
  const [role, setRole] = useState('backend developer');
  const [skills, setSkills] = useState('python,aws,docker');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const predict = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `http://localhost:4000/api/ml/salary?role=${encodeURIComponent(role)}&skills=${encodeURIComponent(skills)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      setResult(data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (token) predict(); }, [token]);

  const pct = result ? Math.round(((result.predicted_min_lpa + result.predicted_max_lpa) / 2) / 1.5) : 0;

  return (
    <div className="card">
      <h2 className="card-title">Salary Intelligence</h2>
      <p style={{ fontSize: '0.8rem', color: 'var(--color-on-surface-variant)', marginBottom: 'var(--space-4)' }}>
        ML-powered salary prediction based on role and skill stack
      </p>

      <div className="salary-inputs">
        <div className="salary-inputs__field">
          <label className="salary-inputs__label">Target Role</label>
          <input
            className="salary-inputs__input"
            value={role}
            onChange={e => setRole(e.target.value)}
            placeholder="e.g. backend developer"
          />
        </div>
        <div className="salary-inputs__field">
          <label className="salary-inputs__label">Your Skills (comma-separated)</label>
          <input
            className="salary-inputs__input"
            value={skills}
            onChange={e => setSkills(e.target.value)}
            placeholder="e.g. python, aws, docker"
          />
        </div>
        <button className="btn btn-primary" onClick={predict} disabled={loading}>
          {loading
            ? <span className="material-symbols-rounded" style={{ fontSize: 18, animation: 'spin 1s linear infinite' }}>sync</span>
            : <><span className="material-symbols-rounded" style={{ fontSize: 18 }}>psychology</span> Predict</>
          }
        </button>
      </div>

      {result && (
        <div className="salary-result">
          <div className="salary-result__range">
            <div className="salary-result__number">
              ₹{result.predicted_min_lpa}L <span>–</span> ₹{result.predicted_max_lpa}L
            </div>
            <p className="salary-result__label">Annual Package (LPA)</p>
          </div>
          <div className="salary-result__gauge">
            <div className="salary-result__gauge-bar">
              <div className="salary-result__gauge-fill" style={{ width: `${Math.min(pct, 100)}%` }} />
            </div>
            <div className="salary-result__gauge-labels">
              <span>₹2L</span>
              <span style={{ color: 'var(--color-primary)', fontWeight: 700 }}>
                {result.confidence >= 0.8 ? '🧠 Trained Model' : '📊 Estimate'}
              </span>
              <span>₹100L</span>
            </div>
          </div>
          {result.skills_considered?.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
              {result.skills_considered.map(s => <span key={s} className="chip chip-primary">{s}</span>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Analytics() {
  const { token } = useAuth();

  return (
    <div className="fade-up">
      <header className="page-header">
        <h1>ML Analytics</h1>
        <p>Machine learning-powered skill forecasts and salary intelligence.</p>
      </header>

      {/* Salary Intelligence */}
      <SalaryWidget token={token} />

      {/* Demand Forecasts */}
      <div style={{ marginTop: 'var(--space-6)' }}>
        <h2 className="section-title" style={{ marginBottom: 'var(--space-4)' }}>6-Month Demand Forecast</h2>
        <div className="forecast-grid">
          {SKILLS_TO_FORECAST.map(skill => (
            <ForecastCard key={skill} skill={skill} token={token} />
          ))}
        </div>
      </div>
    </div>
  );
}
