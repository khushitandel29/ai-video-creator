import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [topic, setTopic] = useState('')
  const [platform, setPlatform] = useState('Shorts') // 'Shorts', 'TikTok', 'Instagram'
  const [aspectRatio, setAspectRatio] = useState('portrait')
  const [voiceProvider, setVoiceProvider] = useState('gtts')
  const [personality, setPersonality] = useState('narrator')
  const [language, setLanguage] = useState('English')
  const [useAvatar, setUseAvatar] = useState(false)
  
  const [isLoading, setIsLoading] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [jobId, setJobId] = useState(null)
  const [history, setHistory] = useState([])
  const [isPublishing, setIsPublishing] = useState(false)
  
  // Interactive Editor State
  const [plannedScript, setPlannedScript] = useState(null)

  useEffect(() => {
    const saved = localStorage.getItem('video_history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  useEffect(() => {
    let pollInterval;
    if (jobId && isLoading) {
      pollInterval = setInterval(async () => {
        try {
          const response = await fetch(`http://127.0.0.1:8000/api/status/${jobId}`);
          const data = await response.json();
          if (data.status === 'completed') {
            setResult(data.result);
            setIsLoading(false);
            setJobId(null);
            const newHistory = [data.result, ...history.slice(0, 9)];
            setHistory(newHistory);
            localStorage.setItem('video_history', JSON.stringify(newHistory));
            clearInterval(pollInterval);
          } else if (data.status === 'failed') {
            setError(data.message);
            setIsLoading(false);
            setJobId(null);
            clearInterval(pollInterval);
          } else {
            setStatusMessage(data.message);
          }
        } catch (err) { console.error(err); }
      }, 3000);
    }
    return () => clearInterval(pollInterval);
  }, [jobId, isLoading, history]);

  const handlePlan = async () => {
    if (!topic.trim()) return;
    setIsLoading(true); setError(null); setPlannedScript(null);
    setStatusMessage('Planning video structure...');
    try {
      const response = await fetch('http://127.0.0.1:8000/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, language }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        setPlannedScript(data.script_data);
      } else {
        setError(data.message);
      }
    } catch (err) { setError('Connection failed.'); }
    finally { setIsLoading(false); }
  }

  const handleGenerate = async (isFromPlan = false) => {
    if (!topic.trim()) return;
    setIsLoading(true); setError(null); setResult(null);
    setStatusMessage('Awakening the AI Creative Engine...');
    try {
      const body = { 
        topic, 
        aspect_ratio: aspectRatio, 
        voice_provider: voiceProvider, 
        personality,
        language,
        use_avatar: useAvatar
      };
      
      if (isFromPlan && plannedScript) {
        body.script_data = plannedScript;
      }

      const response = await fetch('http://127.0.0.1:8000/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (data.status === 'queued') setJobId(data.job_id);
      else { setError(data.message); setIsLoading(false); }
    } catch (err) { setError('Engine disconnected. Ensure Backend is running.'); setIsLoading(false); }
  }

  const handlePublish = async () => {
    if (!result) return;
    setIsPublishing(true);
    try {
      const response = await fetch('http://127.0.0.1:8000/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: result.job_id }),
      });
      const data = await response.json();
      alert(data.message);
    } catch (err) { alert('Publish failed.'); }
    finally { setIsPublishing(false); }
  }

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="logo-area">
          <div className="logo-icon">🚀</div>
          <h2>AI MAGIC <span className="badge">PRO</span></h2>
        </div>
        <div className="history-list">
          <h4 className="sidebar-title">PRODUCTION VAULT</h4>
          {history.length === 0 && <p className="empty-text">No magic yet...</p>}
          {history.map((item, index) => (
            <div key={index} className="history-item" onClick={() => setResult(item)}>
              <div className="history-title">{item.seo.title}</div>
              <div className="history-meta">{item.language} • {Array.isArray(item.script.mood) ? item.script.mood[0].toUpperCase() : item.script.mood.toUpperCase()}</div>
            </div>
          ))}
        </div>
      </aside>

      <main className="main-content">
        <header className="header">
          <h1>Universal <span className="gradient-text">Content Automation</span></h1>
          <p>Generate, Optimize, and Publish viral videos in seconds.</p>
        </header>

        <div className="dashboard-grid">
          <div className="glass-card main-input">
            <div className="input-group">
              <label>What's the topic?</label>
              <input type="text" className="glass-input big" placeholder="e.g. Psychology of Money..." value={topic} onChange={(e) => setTopic(e.target.value)} disabled={isLoading} />
            </div>

            <div className="settings-grid">
              <div className="input-group">
                <label>Platform Preset</label>
                <select className="glass-input" value={platform} onChange={(e) => {
                  setPlatform(e.target.value);
                  setAspectRatio(e.target.value === 'Shorts' || e.target.value === 'TikTok' ? 'portrait' : 'landscape');
                }} disabled={isLoading}>
                  <option value="Shorts">📺 YouTube Shorts</option>
                  <option value="TikTok">🎶 TikTok Reel</option>
                  <option value="Instagram">📸 Instagram Reel</option>
                  <option value="YouTube">🖥️ Full YouTube Video</option>
                </select>
              </div>
              <div className="input-group">
                <label>Target Language</label>
                <select className="glass-input" value={language} onChange={(e) => setLanguage(e.target.value)} disabled={isLoading}>
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Spanish">Spanish</option>
                  <option value="French">French</option>
                  <option value="German">German</option>
                </select>
              </div>
            </div>

            <div className="settings-grid">
              <div className="input-group">
                <label>Voice Engine</label>
                <select className="glass-input" value={voiceProvider} onChange={(e) => setVoiceProvider(e.target.value)} disabled={isLoading}>
                  <option value="gtts">Standard (Free)</option>
                  <option value="elevenlabs">ElevenLabs (Pro)</option>
                </select>
              </div>
              <div className="input-group">
                <label>Personality</label>
                <select className="glass-input" value={personality} onChange={(e) => setPersonality(e.target.value)} disabled={isLoading}>
                  <option value="narrator">Narrator</option>
                  <option value="hype">Energetic Hype</option>
                  <option value="deep">Deep & Chill</option>
                </select>
              </div>
            </div>

            <div className="input-group" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <input type="checkbox" id="avatarCheck" checked={useAvatar} onChange={(e) => setUseAvatar(e.target.checked)} disabled={isLoading} />
              <label htmlFor="avatarCheck" style={{ marginBottom: 0 }}>🎭 Enable Talking AI Avatar (Faceless Level 100)</label>
            </div>

            <div className="action-row" style={{ display: 'flex', gap: '10px' }}>
              <button className="secondary-btn" style={{ flex: 1 }} onClick={handlePlan} disabled={isLoading || !topic.trim()}>
                ✂️ Step 1: Plan & Edit
              </button>
              <button className="generate-btn glow" style={{ flex: 2, marginTop: 0 }} onClick={() => handleGenerate(false)} disabled={isLoading || !topic.trim()}>
                🚀 One-Click Generate
              </button>
            </div>

            {isLoading && (
              <div className="loader-container">
                <div className="loader"><div className="dot"></div><div className="dot"></div><div className="dot"></div></div>
                <p className="status-msg">{statusMessage}</p>
              </div>
            )}
            {error && <div className="error-card">{error}</div>}
          </div>

          <div className="preview-section">
            {result ? (
              <div className="result-container">
                <div className={`video-wrapper ${aspectRatio === 'landscape' ? 'landscape' : ''}`}>
                  <video src={result.video_url} controls autoPlay loop />
                </div>
                <div className="result-actions">
                  <button className="publish-btn" onClick={handlePublish} disabled={isPublishing}>
                    {isPublishing ? 'PUBLISHING...' : '🚀 PUBLISH TO YOUTUBE'}
                  </button>
                  <div className="download-group">
                    <a href={result.video_url} download className="icon-btn">💾 Video</a>
                    <a href={result.thumbnail_url} download className="icon-btn">🖼️ Thumbnail</a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="empty-preview">
                 <div className="empty-icon">✨</div>
                 <p>Ready to bring your idea to life.</p>
              </div>
            )}
          </div>
        </div>

        {/* Interactive Editor Section */}
        {plannedScript && (
          <div className="data-sections" style={{ marginTop: '20px' }}>
            <div className="glass-card" style={{ gridColumn: 'span 2' }}>
              <h3>Interactive Editor</h3>
              <p style={{ color: 'var(--text-dim)', marginBottom: '1rem' }}>Edit the script and visual queries below before generating the video.</p>
              
              <div className="settings-grid">
                <div className="input-group">
                  <label>Hook Script</label>
                  <textarea className="glass-input" value={plannedScript.hook} onChange={(e) => setPlannedScript({...plannedScript, hook: e.target.value})} />
                </div>
                <div className="input-group">
                  <label>Hook Visual Query</label>
                  <input className="glass-input" value={plannedScript.visual_queries.hook} onChange={(e) => setPlannedScript({...plannedScript, visual_queries: {...plannedScript.visual_queries, hook: e.target.value}})} />
                </div>
              </div>

              <div className="settings-grid">
                <div className="input-group">
                  <label>Body Script</label>
                  <textarea className="glass-input" value={plannedScript.body} onChange={(e) => setPlannedScript({...plannedScript, body: e.target.value})} />
                </div>
                <div className="input-group">
                  <label>Body Visual Queries (Comma separated)</label>
                  <input className="glass-input" value={plannedScript.visual_queries.body.join(', ')} onChange={(e) => setPlannedScript({...plannedScript, visual_queries: {...plannedScript.visual_queries, body: e.target.value.split(',').map(s => s.trim())}})} />
                </div>
              </div>

              <div className="settings-grid">
                <div className="input-group">
                  <label>CTA Script</label>
                  <textarea className="glass-input" value={plannedScript.cta} onChange={(e) => setPlannedScript({...plannedScript, cta: e.target.value})} />
                </div>
                <div className="input-group">
                  <label>CTA Visual Query</label>
                  <input className="glass-input" value={plannedScript.visual_queries.cta} onChange={(e) => setPlannedScript({...plannedScript, visual_queries: {...plannedScript.visual_queries, cta: e.target.value}})} />
                </div>
              </div>

              <button className="generate-btn glow" onClick={() => handleGenerate(true)}>
                🎬 Step 2: Generate Video from Edited Plan
              </button>
            </div>
          </div>
        )}

        {result && (
          <div className="data-sections">
             <div className="glass-card">
                <h3>Script Storyboard</h3>
                <div className="script-container">
                  <div className="script-part"><strong>HOOK:</strong> {result.script.hook}</div>
                  <div className="script-part"><strong>STORY:</strong> {result.script.body}</div>
                  <div className="script-part"><strong>CTA:</strong> {result.script.cta}</div>
                </div>
             </div>
             <div className="glass-card">
                <h3>SEO Optimization</h3>
                <div className="seo-item">
                  <label>CATCHY TITLE</label>
                  <div className="data-box">{result.seo.title}</div>
                </div>
                <div className="seo-item">
                  <label>TAGS</label>
                  <div className="tags-cloud">
                    {result.seo.tags.map((t, i) => <span key={i} className="tag">#{t}</span>)}
                  </div>
                </div>
                <div className="seo-item">
                  <label>DESCRIPTION</label>
                  <div className="data-box scrollable">{result.seo.description}</div>
                </div>
             </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
