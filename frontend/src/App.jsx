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
  const [useCartoon, setUseCartoon] = useState(false)
  const [stylePreset, setStylePreset] = useState('Disney')
  
  const [isLoading, setIsLoading] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [jobId, setJobId] = useState(null)
  const [history, setHistory] = useState([])
  const [isPublishing, setIsPublishing] = useState(false)
  
  // Interactive Editor State
  const [plannedScript, setPlannedScript] = useState(null)
  const [activeTab, setActiveTab] = useState('script')
  const [promptInput, setPromptInput] = useState('')
  const [promptVideoUrl, setPromptVideoUrl] = useState('')
  const [isPromptLoading, setIsPromptLoading] = useState(false)
  const [avatarScript, setAvatarScript] = useState('')
  const [avatarVideoUrl, setAvatarVideoUrl] = useState('')
  const [isAvatarLoading, setIsAvatarLoading] = useState(false)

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

  const handleCreateBlankScript = () => {
    setPlannedScript({
      hook: 'Type your hook here...',
      body: 'Type your main story or content here...',
      cta: 'Type your call to action here...',
      visual_queries: {
        hook: 'Describe the first scene',
        body: ['Describe scene 2', 'Describe scene 3'],
        cta: 'Describe the final scene'
      },
      title: topic || 'Custom Video',
      description: 'Custom video description',
      tags: ['custom', 'video']
    });
  }

  const handleGenerate = async (isFromPlan = false) => {
    const effectiveTopic = topic.trim() || (isFromPlan ? plannedScript?.title : 'Custom Video');
    if (!effectiveTopic && !isFromPlan) return; // Block if both are missing on non-plan mode
    
    setIsLoading(true); setError(null); setResult(null);
    setStatusMessage('Awakening the AI Creative Engine...');
    try {
      const body = { 
        topic: effectiveTopic, 
        aspect_ratio: aspectRatio, 
        voice_provider: voiceProvider, 
        personality,
        language,
        use_avatar: useAvatar,
        use_cartoon: useCartoon,
        style_preset: stylePreset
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
        
        <nav className="sidebar-nav" style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
          <button 
            className={`nav-item ${activeTab === 'script' ? 'active' : ''}`} 
            onClick={() => setActiveTab('script')}
            style={{
              background: activeTab === 'script' ? 'rgba(138, 43, 226, 0.2)' : 'none',
              border: 'none',
              color: activeTab === 'script' ? 'white' : 'var(--text-dim)',
              padding: '10px 15px',
              borderRadius: '8px',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              transition: 'all 0.2s'
            }}
          >
            ✍️ Script to Video
          </button>
          <button 
            className={`nav-item ${activeTab === 'avatar' ? 'active' : ''}`} 
            onClick={() => setActiveTab('avatar')}
            style={{
              background: activeTab === 'avatar' ? 'rgba(138, 43, 226, 0.2)' : 'none',
              border: 'none',
              color: activeTab === 'avatar' ? 'white' : 'var(--text-dim)',
              padding: '10px 15px',
              borderRadius: '8px',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              transition: 'all 0.2s'
            }}
          >
            🎭 Avatar Studio
          </button>
          <button 
            className={`nav-item ${activeTab === 'prompt' ? 'active' : ''}`} 
            onClick={() => setActiveTab('prompt')}
            style={{
              background: activeTab === 'prompt' ? 'rgba(138, 43, 226, 0.2)' : 'none',
              border: 'none',
              color: activeTab === 'prompt' ? 'white' : 'var(--text-dim)',
              padding: '10px 15px',
              borderRadius: '8px',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              transition: 'all 0.2s'
            }}
          >
            🎨 Prompt to Video
          </button>
        </nav>

        <div className="history-list">
          <h4 className="sidebar-title">PRODUCTION VAULT</h4>
          {history.length === 0 && <p className="empty-text">No magic yet...</p>}
          {history.map((item, index) => (
            <div key={index} className="history-item" onClick={() => setResult(item)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
              <div style={{ maxWidth: '80%' }}>
                <div className="history-title" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.seo.title}</div>
                <div className="history-meta">{item.language} • {item.script?.mood ? (Array.isArray(item.script.mood) ? item.script.mood[0].toUpperCase() : item.script.mood.toUpperCase()) : 'N/A'}</div>
              </div>
              <button 
                className="delete-history-btn" 
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  cursor: 'pointer',
                  fontSize: '14px',
                  opacity: 0.6,
                  padding: '5px'
                }}
                onClick={(e) => {
                  e.stopPropagation(); // Prevent loading the video
                  if (window.confirm('Delete this video from history?')) {
                    const newHistory = history.filter((_, i) => i !== index);
                    setHistory(newHistory);
                    localStorage.setItem('video_history', JSON.stringify(newHistory));
                    
                    // Clear preview if it's the active video!
                    if (result && result.job_id === item.job_id) {
                      setResult(null);
                    }
                  }
                }}
                onMouseOver={(e) => e.target.style.opacity = 1}
                onMouseOut={(e) => e.target.style.opacity = 0.6}
              >
                🗑️
              </button>
            </div>
          ))}
        </div>
      </aside>

      <main className="main-content">
        <header className="header">
          <h1>Universal <span className="gradient-text">Content Automation</span></h1>
          <p>Generate, Optimize, and Publish viral videos in seconds.</p>
        </header>

        {activeTab === 'script' && (
          <>
            <div className="dashboard-grid">
              <div className="glass-card main-input">
                <div className="input-group">
                  <label>What's the topic?</label>
                  <input type="text" className="glass-input big" placeholder="e.g. Psychology of Money..." value={topic} onChange={(e) => setTopic(e.target.value)} disabled={isLoading} />
                </div>

                <div className="settings-grid">
                  <div className="input-group">
                    <label>Platform Preset</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                      {[
                        { name: 'Shorts', label: 'Shorts', icon: '📺' },
                        { name: 'TikTok', label: 'TikTok', icon: '🎶' },
                        { name: 'Instagram', label: 'Reels', icon: '📸' },
                        { name: 'YouTube', label: 'YouTube', icon: '🖥️' }
                      ].map(p => (
                        <div 
                          key={p.name}
                          onClick={() => {
                            setPlatform(p.name);
                            setAspectRatio(p.name === 'Shorts' || p.name === 'TikTok' ? 'portrait' : 'landscape');
                          }}
                          style={{
                            background: platform === p.name ? 'rgba(138, 43, 226, 0.2)' : 'rgba(0,0,0,0.2)',
                            border: platform === p.name ? '1px solid var(--primary)' : '1px solid var(--glass-border)',
                            borderRadius: '8px',
                            padding: '8px',
                            textAlign: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                          onMouseOver={(e) => { if (platform !== p.name) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)'; }}
                          onMouseOut={(e) => { if (platform !== p.name) e.currentTarget.style.borderColor = 'var(--glass-border)'; }}
                        >
                          <div style={{ fontSize: '1.2rem' }}>{p.icon}</div>
                          <div style={{ fontSize: '0.75rem', color: platform === p.name ? 'white' : 'var(--text-dim)' }}>{p.label}</div>
                        </div>
                      ))}
                    </div>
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

                <div className="input-group" style={{ marginTop: '15px' }}>
                  <label>Visual Style (For Cartoon Mode)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px' }}>
                    {[
                      { name: 'Disney', label: 'Disney 3D', icon: '🏰' },
                      { name: 'Anime', label: 'Anime', icon: '🌸' },
                      { name: 'Watercolor', label: 'Watercolor', icon: '🎨' },
                      { name: 'Cyberpunk', label: 'Cyberpunk', icon: '🌆' },
                      { name: 'Comic', label: 'Comic', icon: '💥' }
                    ].map(style => (
                      <div 
                        key={style.name}
                        onClick={() => setStylePreset(style.name)}
                        style={{
                          background: stylePreset === style.name ? 'rgba(138, 43, 226, 0.2)' : 'rgba(0,0,0,0.2)',
                          border: stylePreset === style.name ? '1px solid var(--primary)' : '1px solid var(--glass-border)',
                          borderRadius: '10px',
                          padding: '10px',
                          textAlign: 'center',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                          boxShadow: stylePreset === style.name ? '0 0 10px rgba(138, 43, 226, 0.3)' : 'none'
                        }}
                        onMouseOver={(e) => { if (stylePreset !== style.name) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)'; }}
                        onMouseOut={(e) => { if (stylePreset !== style.name) e.currentTarget.style.borderColor = 'var(--glass-border)'; }}
                      >
                        <div style={{ fontSize: '1.5rem', marginBottom: '5px' }}>{style.icon}</div>
                        <div style={{ fontSize: '0.8rem', color: stylePreset === style.name ? 'white' : 'var(--text-dim)' }}>{style.label}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="input-group" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input type="checkbox" id="avatarCheck" checked={useAvatar} onChange={(e) => setUseAvatar(e.target.checked)} disabled={isLoading} />
                  <label htmlFor="avatarCheck" style={{ marginBottom: 0 }}>🎭 Enable Talking AI Avatar (Faceless Level 100)</label>
                </div>

                <div className="input-group" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input type="checkbox" id="cartoonCheck" checked={useCartoon} onChange={(e) => setUseCartoon(e.target.checked)} disabled={isLoading} />
                  <label htmlFor="cartoonCheck" style={{ marginBottom: 0 }}>🎨 Enable Free Cartoon Mode (Pixar Style)</label>
                </div>

                <div className="action-row" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button className="secondary-btn" style={{ flex: 1 }} onClick={handlePlan} disabled={isLoading || !topic.trim()}>
                    ✂️ AI Plan & Edit
                  </button>
                  <button className="secondary-btn" style={{ flex: 1 }} onClick={handleCreateBlankScript} disabled={isLoading}>
                    📝 Write My Script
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

            {/* Professional Storyboard Editor */}
            {plannedScript && (
              <div className="data-sections" style={{ marginTop: '20px' }}>
                <div className="glass-card" style={{ gridColumn: 'span 2', border: '1px solid var(--primary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <div>
                      <h3>🎬 Video Storyboard Studio</h3>
                      <p style={{ color: 'var(--text-dim)' }}>Write your script and describe the visuals for each scene to get perfect matching videos.</p>
                    </div>
                    <button className="secondary-btn" onClick={() => setPlannedScript(null)}>✕ Close</button>
                  </div>
                  
                  {/* Scene 1: Hook */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px', background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '10px' }}>
                    <div className="input-group">
                      <label style={{ color: 'var(--primary)' }}>🎬 Scene 1: Hook (What the voice says)</label>
                      <textarea 
                        className="glass-input" 
                        style={{ height: '100px' }} 
                        placeholder="Write your attention-grabbing hook here..."
                        value={plannedScript.hook} 
                        onChange={(e) => setPlannedScript({...plannedScript, hook: e.target.value})}
                      />
                    </div>
                    <div className="input-group">
                      <label style={{ color: 'var(--primary)' }}>🖼️ Hook Visuals (What we see)</label>
                      <textarea 
                        className="glass-input" 
                        style={{ height: '100px' }} 
                        placeholder="Describe the image or video here (e.g., 'A cute baby lion roaring in the jungle')"
                        value={plannedScript.visual_queries.hook} 
                        onChange={(e) => setPlannedScript({...plannedScript, visual_queries: {...plannedScript.visual_queries, hook: e.target.value}})}
                      />
                    </div>
                  </div>

                  {/* Scene 2: Body */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px', background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '10px' }}>
                    <div className="input-group">
                      <label style={{ color: 'var(--primary)' }}>📖 Scene 2: Story (What the voice says)</label>
                      <textarea 
                        className="glass-input" 
                        style={{ height: '150px' }} 
                        placeholder="Write the main story or content here..."
                        value={plannedScript.body} 
                        onChange={(e) => setPlannedScript({...plannedScript, body: e.target.value})}
                      />
                    </div>
                    <div className="input-group">
                      <label style={{ color: 'var(--primary)' }}>🖼️ Story Visuals (Describe scenes separated by commas)</label>
                      <textarea 
                        className="glass-input" 
                        style={{ height: '150px' }} 
                        placeholder="Example: 'Cute duck swimming, Sun shining in sky, Duck walking on grass'"
                        value={Array.isArray(plannedScript.visual_queries.body) ? plannedScript.visual_queries.body.join(', ') : plannedScript.visual_queries.body} 
                        onChange={(e) => setPlannedScript({...plannedScript, visual_queries: {...plannedScript.visual_queries, body: e.target.value.split(',').map(s => s.trim())}})}
                      />
                    </div>
                  </div>

                  {/* Scene 3: CTA */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px', background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '10px' }}>
                    <div className="input-group">
                      <label style={{ color: 'var(--primary)' }}>📢 Scene 3: Call to Action (What the voice says)</label>
                      <textarea 
                        className="glass-input" 
                        style={{ height: '80px' }} 
                        placeholder="Write your call to action (e.g., 'Subscribe for more!')"
                        value={plannedScript.cta} 
                        onChange={(e) => setPlannedScript({...plannedScript, cta: e.target.value})}
                      />
                    </div>
                    <div className="input-group">
                      <label style={{ color: 'var(--primary)' }}>🖼️ CTA Visuals (What we see)</label>
                      <textarea 
                        className="glass-input" 
                        style={{ height: '80px' }} 
                        placeholder="Describe the final scene..."
                        value={plannedScript.visual_queries.cta} 
                        onChange={(e) => setPlannedScript({...plannedScript, visual_queries: {...plannedScript.visual_queries, cta: e.target.value}})}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.5rem' }}>
                    <button className="generate-btn glow" style={{ width: 'auto', padding: '0 40px' }} onClick={() => handleGenerate(true)} disabled={isLoading}>
                      🚀 Generate Perfect Video from Storyboard
                    </button>
                  </div>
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
          </>
        )}

        {activeTab === 'avatar' && (
          <div className="placeholder-tab" style={{ padding: '40px', background: 'var(--card-bg)', borderRadius: '24px', textAlign: 'center', marginTop: '20px' }}>
            <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🎭</div>
            <h2 style={{ fontSize: '2rem', marginBottom: '10px' }}>AI Avatar Studio</h2>
            <p style={{ color: 'var(--text-dim)', maxWidth: '600px', margin: '0 auto 20px' }}>
              Create realistic talking avatars from text. Inspired by **HeyGen** and **Synthesia**.
            </p>
            
            <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'left' }}>
              <div className="input-group">
                <label>What should the avatar say?</label>
                <textarea 
                  className="glass-input" 
                  placeholder="Welcome to our video! Today we are learning about AI..." 
                  style={{ height: '120px' }}
                  value={avatarScript}
                  onChange={(e) => setAvatarScript(e.target.value)}
                  disabled={isAvatarLoading}
                ></textarea>
              </div>

              <div className="input-group">
                <label>Avatar Character</label>
                <select className="glass-input" disabled={isAvatarLoading}>
                  <option value="">Default Male (Christopher)</option>
                  <option value="female">Default Female (Jenny)</option>
                </select>
                <small style={{ color: 'var(--text-dim)', marginTop: '5px', display: 'block' }}>
                  Pro tip: Custom images can be used in the full project mode.
                </small>
              </div>

              <div style={{ padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '10px', marginBottom: '15px', fontSize: '0.9rem' }}>
                🔒 Note: This calls the D-ID API. Ensure your key is in the backend `.env` file.
              </div>

              <button 
                className="generate-btn glow" 
                onClick={async () => {
                  if (!avatarScript.trim()) return;
                  setIsAvatarLoading(true);
                  try {
                    const res = await fetch('http://127.0.0.1:8000/api/generate-avatar', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ script_text: avatarScript })
                    });
                    const data = await res.json();
                    if (data.status === 'success') {
                      setAvatarVideoUrl(data.avatar_url);
                    } else {
                      alert(data.message);
                    }
                  } catch (e) {
                    alert("Error generating avatar");
                  }
                  setIsAvatarLoading(false);
                }}
                disabled={isAvatarLoading}
              >
                {isAvatarLoading ? 'Generating Avatar (May take 1-2 mins)...' : 'Generate Talking Avatar'}
              </button>

              {avatarVideoUrl && (
                <div style={{ marginTop: '20px' }}>
                  <h3 style={{ marginBottom: '10px' }}>Result Avatar:</h3>
                  <div className="video-wrapper" style={{ borderRadius: '12px', overflow: 'hidden', maxWidth: '300px', margin: '0 auto' }}>
                    <video src={avatarVideoUrl} controls autoPlay loop style={{ width: '100%' }} />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'prompt' && (
          <div className="placeholder-tab" style={{ padding: '40px', background: 'var(--card-bg)', borderRadius: '24px', textAlign: 'center', marginTop: '20px' }}>
            <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🎨</div>
            <h2 style={{ fontSize: '2rem', marginBottom: '10px' }}>Prompt to Video</h2>
            <p style={{ color: 'var(--text-dim)', maxWidth: '600px', margin: '0 auto 20px' }}>
              Generate videos directly from text prompts. Inspired by **Runway** and **Pika**.
            </p>
            <div className="glass-card" style={{ maxWidth: '500px', margin: '0 auto', textAlign: 'left' }}>
              <div className="input-group">
                <label>Video Prompt</label>
                <textarea 
                  className="glass-input" 
                  placeholder="A cinematic shot of a red car driving through a desert..." 
                  style={{ height: '100px' }}
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  disabled={isPromptLoading}
                ></textarea>
              </div>
              <button 
                className="generate-btn glow" 
                onClick={async () => {
                  if (!promptInput.trim()) return;
                  setIsPromptLoading(true);
                  try {
                    const res = await fetch('http://127.0.0.1:8000/api/prompt-to-video', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ prompt: promptInput })
                    });
                    const data = await res.json();
                    if (data.status === 'success') {
                      setPromptVideoUrl(data.video_url);
                    } else {
                      alert(data.message);
                    }
                  } catch (e) {
                    alert("Error generating video");
                  }
                  setIsPromptLoading(false);
                }}
                disabled={isPromptLoading}
              >
                {isPromptLoading ? 'Generating...' : 'Generate Video'}
              </button>

              {promptVideoUrl && (
                <div style={{ marginTop: '20px' }}>
                  <h3 style={{ marginBottom: '10px' }}>Result Video:</h3>
                  <div className="video-wrapper landscape" style={{ borderRadius: '12px', overflow: 'hidden' }}>
                    <video src={promptVideoUrl} controls autoPlay loop style={{ width: '100%' }} />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
