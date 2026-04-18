import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useAuth } from '../context/AuthContext';
import './Resume.css';

const OPTIMIZATION_TIPS = [
  { icon: 'bar_chart',   title: 'Quantify Impact',    body: 'Instead of "improved backend", use "reduced API latency by 40%".' },
  { icon: 'key',         title: 'Keyword Alignment',  body: 'Ensure specific framework names (e.g., React, Node.js) are explicitly stated.' },
  { icon: 'workspace_premium', title: 'Certifications', body: 'Consider adding recognized AWS or Azure certifications to stand out.' },
  { icon: 'edit_note',   title: 'Action Verbs',       body: 'Start bullet points with: Built, Architected, Deployed, Optimized, Automated.' },
];

const STATES = { idle: 'idle', uploading: 'uploading', done: 'done', error: 'error' };

export default function Resume() {
  const { token } = useAuth();
  const [state, setState] = useState(STATES.idle);
  const [result, setResult] = useState(null);
  const [fileName, setFileName] = useState('');

  const onDrop = useCallback(async (accepted) => {
    if (!accepted.length || !token) return;
    const file = accepted[0];
    setFileName(file.name);
    setState(STATES.uploading);

    const formData = new FormData();
    formData.append('resume', file);

    try {
      const response = await fetch('http://localhost:4000/api/resume/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData,
      });
      
      const data = await response.json();
      if (data.success) {
        setResult({
          skills: data.data.extractedSkills,
          gaps: data.data.gapAnalysis,
        });
        setState(STATES.done);
      } else {
        setState(STATES.error);
      }
    } catch (err) {
      console.error(err);
      setState(STATES.error);
    }
  }, [token]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'], 'text/plain': ['.txt'] },
    maxSize: 5 * 1024 * 1024,
    multiple: false,
  });

  const reset = () => { setState(STATES.idle); setResult(null); setFileName(''); };

  return (
    <div className="fade-up">
      <header className="page-header">
        <h1>Resume Analyzer</h1>
        <p>Upload your resume to extract key skills, identify gaps, and receive actionable optimization suggestions.</p>
      </header>

      <div className="resume-layout">
        {/* Upload Zone */}
        <div className="resume-upload-col">
          <div
            {...getRootProps()}
            className={`dropzone ${isDragActive ? 'dropzone--active' : ''} ${state === STATES.done ? 'dropzone--done' : ''}`}
          >
            <input {...getInputProps()} />
            {state === STATES.idle && (
              <>
                <div className="dropzone__icon">
                  <span className="material-symbols-rounded">{isDragActive ? 'file_download' : 'upload_file'}</span>
                </div>
                <h3 className="dropzone__title">{isDragActive ? 'Drop it here...' : 'Drop your resume here'}</h3>
                <p className="dropzone__sub">We accept PDF, DOCX, and TXT files up to 5MB.</p>
                <button className="btn btn-primary" style={{ marginTop: 'var(--space-4)' }} type="button">
                  <span className="material-symbols-rounded">folder_open</span>
                  Browse Files
                </button>
              </>
            )}

            {state === STATES.uploading && (
              <div className="dropzone__processing">
                <div className="resume-spinner">
                  <div className="resume-spinner__ring" />
                  <span className="material-symbols-rounded">psychology</span>
                </div>
                <p className="dropzone__title">Analyzing {fileName}…</p>
                <p className="dropzone__sub">Intelligence engine parsing your history</p>
              </div>
            )}

            {state === STATES.done && (
              <div className="dropzone__success">
                <span className="material-symbols-rounded" style={{ fontSize: 40, color: 'var(--color-tertiary)' }}>check_circle</span>
                <p className="dropzone__title">{fileName}</p>
                <p className="dropzone__sub">{result?.skills?.length} skills extracted</p>
                <button className="btn btn-ghost" style={{ marginTop: 'var(--space-3)', fontSize: '0.8rem' }} onClick={e => { e.stopPropagation(); reset(); }}>
                  Upload another
                </button>
              </div>
            )}
          </div>

          {/* Optimization Tips */}
          <div className="card" style={{ marginTop: 'var(--space-5)' }}>
            <h2 className="card-title">Optimization Tips</h2>
            <div className="tips-list">
              {OPTIMIZATION_TIPS.map(tip => (
                <div key={tip.title} className="tip-item">
                  <div className="tip-item__icon">
                    <span className="material-symbols-rounded">{tip.icon}</span>
                  </div>
                  <div>
                    <p className="tip-item__title">{tip.title}</p>
                    <p className="tip-item__body">{tip.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Results Panel */}
        <div className="resume-results-col">
          {/* Skill Extraction */}
          <div className="card analysis-panel">
            <div className="analysis-panel__header">
              <span className="material-symbols-rounded" style={{ color: 'var(--color-primary)' }}>workspace_premium</span>
              <h2 className="card-title" style={{ margin: 0 }}>Skill Extraction</h2>
            </div>
            {state === STATES.done && result ? (
              <div className="chips-cloud">
                {result.skills.map(s => <span key={s} className="chip chip-primary">{s}</span>)}
              </div>
            ) : (
              <p className="analysis-panel__placeholder">Awaiting document…</p>
            )}
          </div>

          {/* Gap Analysis */}
          <div className="card analysis-panel">
            <div className="analysis-panel__header">
              <span className="material-symbols-rounded" style={{ color: 'var(--color-secondary)' }}>compare_arrows</span>
              <h2 className="card-title" style={{ margin: 0 }}>Gap Analysis</h2>
            </div>
            {state === STATES.done && result ? (
              <>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-on-surface-variant)', marginBottom: 'var(--space-4)' }}>
                  Skills in top market demand that you're missing:
                </p>
                <div className="chips-cloud">
                  {result.gaps.map(s => <span key={s} className="chip chip-secondary">{s}</span>)}
                </div>
              </>
            ) : (
              <p className="analysis-panel__placeholder">Ready to compare vs target roles</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
