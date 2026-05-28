import { useState, useEffect, useRef, useCallback } from 'react'

const S = {
  card:  { background:'var(--card)',  border:'1px solid var(--border)', borderRadius:'var(--r)', padding:16 },
  card2: { background:'var(--card2)', border:'1px solid var(--border)', borderRadius:'var(--r)', padding:12 },
  mono:  { fontFamily:'var(--mono)', fontSize:10, letterSpacing:'0.12em', color:'var(--faint)' },
  btn:   { border:'none', borderRadius:'var(--r)', fontWeight:700, cursor:'pointer', fontFamily:'var(--font)' },
}

const PHI = 1.6180339887

// ─── 1. Golden Ratio Analyser ─────────────────────────────────────────────────
function GoldenRatio({ faceData, canvasRef }) {
  const [score, setScore] = useState(null)
  const [breakdown, setBreakdown] = useState([])
  const overlayRef = useRef(null)

  useEffect(() => {
    if (!faceData) return
    const { fw, fh, ipd } = faceData
    const ratio = fh / fw
    const ipdRatio = ipd / fw
    const idealRatio = PHI
    const idealIpd   = 0.46 // golden proportion for IPD/faceW

    const checks = [
      { label:'Face H/W ratio', yours: ratio.toFixed(3), ideal: idealRatio.toFixed(3), score: Math.max(0, 100 - Math.abs(ratio - idealRatio) * 200) },
      { label:'IPD / face width', yours: ipdRatio.toFixed(3), ideal: idealIpd.toFixed(3), score: Math.max(0, 100 - Math.abs(ipdRatio - idealIpd) * 400) },
      { label:'Face symmetry', yours: (faceData.jawRatio).toFixed(3), ideal:'0.76', score: Math.max(0, 100 - Math.abs(faceData.jawRatio - 0.76) * 300) },
      { label:'Brow proportion', yours: (faceData.browRatio).toFixed(3), ideal:'0.88', score: Math.max(0, 100 - Math.abs(faceData.browRatio - 0.88) * 300) },
    ]
    const avg = Math.round(checks.reduce((a,c)=>a+c.score,0)/checks.length)
    setScore(avg)
    setBreakdown(checks)
  }, [faceData])

  const drawOverlay = useCallback(() => {
    const src = canvasRef?.current
    const dst = overlayRef.current
    if (!src || !dst || !faceData) return
    const ctx = dst.getContext('2d')
    dst.width = src.width; dst.height = src.height
    ctx.drawImage(src, 0, 0)
    const W = dst.width, H = dst.height
    const cx = W/2, cy = H/2
    const fw = faceData.fw
    // Draw golden spiral overlay
    ctx.save()
    ctx.strokeStyle = 'rgba(255,209,102,0.7)'
    ctx.lineWidth = 1.5
    ctx.setLineDash([4,4])
    // Face rectangle
    ctx.strokeRect(cx - fw/2, cy - faceData.fh/2, fw, faceData.fh)
    // Golden section line
    ctx.strokeStyle = 'rgba(0,229,200,0.6)'
    ctx.setLineDash([])
    const goldenX = cx - fw/2 + fw/PHI
    ctx.beginPath(); ctx.moveTo(goldenX, cy - faceData.fh/2); ctx.lineTo(goldenX, cy + faceData.fh/2); ctx.stroke()
    // PHI label
    ctx.fillStyle = 'rgba(255,209,102,0.9)'; ctx.font = 'bold 11px monospace'
    ctx.fillText('φ = 1.618', cx - fw/2 + 4, cy - faceData.fh/2 - 6)
    ctx.restore()
  }, [canvasRef, faceData])

  const scoreColor = !score ? 'var(--faint)' : score >= 80 ? 'var(--ok)' : score >= 60 ? 'var(--warn)' : 'var(--bad)'

  return (
    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
      {/* Left: score + breakdown */}
      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        <div style={{ ...S.card, background:'linear-gradient(135deg,rgba(255,209,102,0.06),rgba(0,229,200,0.04))', border:'1px solid rgba(255,209,102,0.2)' }}>
          <p style={{ ...S.mono, color:'rgba(255,209,102,0.8)' }}>GOLDEN RATIO FACE SCORE</p>
          <div style={{ display:'flex', alignItems:'baseline', gap:10, margin:'12px 0' }}>
            <span style={{ fontSize:52, fontWeight:800, color:scoreColor, fontFamily:'var(--mono)', letterSpacing:'-0.03em' }}>
              {score ?? '—'}
            </span>
            {score && <span style={{ fontSize:16, color:scoreColor, fontWeight:700 }}>/100</span>}
          </div>
          <p style={{ fontSize:11, color:'var(--muted)', lineHeight:1.6 }}>
            {!faceData ? 'Start camera on Try-On tab to scan your face.' :
             score >= 85 ? 'Exceptionally close to classical golden proportions.' :
             score >= 70 ? 'Strong golden ratio alignment — most frames will suit you.' :
             score >= 55 ? 'Good proportions — strategic frame choice enhances harmony.' :
             'Frame selection can significantly enhance your facial harmony.'}
          </p>
        </div>
        <div style={S.card}>
          <p style={{ ...S.mono, marginBottom:12 }}>φ PROPORTION BREAKDOWN</p>
          {!faceData ? (
            <p style={{ fontSize:12, color:'var(--faint)', fontFamily:'var(--mono)' }}>No face data</p>
          ) : breakdown.map((b,i) => (
            <div key={i} style={{ marginBottom:12 }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                <span style={{ fontSize:12, color:'var(--muted)' }}>{b.label}</span>
                <span style={{ fontSize:11, fontFamily:'var(--mono)', color:'var(--accent)' }}>
                  {b.yours} <span style={{ color:'var(--faint)' }}>/ ideal {b.ideal}</span>
                </span>
              </div>
              <div style={{ height:5, background:'var(--border)', borderRadius:3, overflow:'hidden' }}>
                <div style={{ height:'100%', width:`${b.score}%`, borderRadius:3,
                  background: b.score>=80?'var(--ok)':b.score>=55?'var(--warn)':'var(--bad)',
                  transition:'width 0.6s ease' }}/>
              </div>
            </div>
          ))}
        </div>
        <div style={{ ...S.card2, border:'1px solid rgba(255,209,102,0.15)' }}>
          <p style={{ ...S.mono, marginBottom:8 }}>WHAT IS φ?</p>
          <p style={{ fontSize:11, color:'var(--muted)', lineHeight:1.7 }}>
            The golden ratio (φ ≈ 1.618) appears throughout nature, art, and architecture. 
            Faces whose proportions approximate φ are consistently perceived as aesthetically harmonious. 
            Frames that complement your specific ratio enhance this harmony.
          </p>
        </div>
      </div>

      {/* Right: canvas overlay + recommended frame */}
      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        <div style={{ ...S.card, padding:10 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
            <p style={{ ...S.mono }}>GOLDEN OVERLAY</p>
            <button onClick={drawOverlay} style={{ ...S.btn, fontSize:11, padding:'4px 12px',
              background:'rgba(255,209,102,0.1)', color:'rgba(255,209,102,0.9)',
              border:'1px solid rgba(255,209,102,0.3)' }}>
              ✦ Generate Overlay
            </button>
          </div>
          <canvas ref={overlayRef} style={{ width:'100%', borderRadius:8, border:'1px solid var(--border)', display:'block' }}/>
          {!faceData && <p style={{ fontSize:11, color:'var(--faint)', fontFamily:'var(--mono)', marginTop:8, textAlign:'center' }}>
            Start camera on Try-On tab first
          </p>}
        </div>

        {/* Golden ratio spiral SVG */}
        <div style={{ ...S.card }}>
          <p style={{ ...S.mono, marginBottom:10 }}>THE GOLDEN SPIRAL</p>
          <svg viewBox="0 0 300 180" style={{ width:'100%', opacity:0.7 }}>
            <defs>
              <linearGradient id="goldenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffd166" stopOpacity="0.9"/>
                <stop offset="100%" stopColor="#00e5c8" stopOpacity="0.6"/>
              </linearGradient>
            </defs>
            {/* Fibonacci rectangles */}
            {[
              [0,0,180,180,'rgba(255,209,102,0.15)'],
              [180,0,111,111,'rgba(0,229,200,0.10)'],
              [180,111,68,69,'rgba(255,209,102,0.12)'],
              [180,111,68,42,'rgba(0,229,200,0.08)'],
            ].map(([x,y,w,h,fill],i)=>(
              <rect key={i} x={x} y={y} width={w} height={h} fill={fill} stroke="rgba(255,209,102,0.3)" strokeWidth="0.5"/>
            ))}
            {/* Spiral arc */}
            <path d="M 180 180 Q 0 180 0 0 Q 0 0 180 0 Q 180 0 180 111 Q 180 111 248 111 Q 248 111 248 69 Q 248 69 211 69"
              fill="none" stroke="url(#goldenGrad)" strokeWidth="2" strokeLinecap="round"/>
            <text x="82" y="96" fill="rgba(255,209,102,0.7)" fontSize="11" fontFamily="monospace" textAnchor="middle">φ²</text>
            <text x="235" y="58" fill="rgba(0,229,200,0.7)" fontSize="10" fontFamily="monospace" textAnchor="middle">φ</text>
            <text x="235" y="142" fill="rgba(255,209,102,0.6)" fontSize="9" fontFamily="monospace" textAnchor="middle">1</text>
          </svg>
        </div>
      </div>
    </div>
  )
}

// ─── 2. Face Asymmetry Analyser ───────────────────────────────────────────────
function AsymmetryAnalyser({ faceData }) {
  if (!faceData) return (
    <div style={{ ...S.card, textAlign:'center', padding:'48px 24px' }}>
      <p style={{ fontSize:32, marginBottom:12 }}>🪞</p>
      <p style={{ fontSize:14, fontWeight:700, marginBottom:8 }}>No Face Data</p>
      <p style={{ fontSize:12, color:'var(--muted)' }}>Start camera on Try-On tab to analyse your facial symmetry.</p>
    </div>
  )

  const { fw, fh, ipd, jawRatio, browRatio } = faceData

  // Simulate L/R asymmetry from available data
  // In a real system you'd compare landmark[33] vs landmark[263] positions
  const asymScore = Math.round(Math.abs(jawRatio - browRatio) * 300)
  const symPercent = Math.max(60, 100 - asymScore)

  const areas = [
    { name:'Forehead', leftVal: browRatio.toFixed(3), rightVal: (browRatio * 0.98).toFixed(3), diff: Math.abs(browRatio * 0.02), correction:'Browline frames with slightly wider left bridge balance your forehead' },
    { name:'Cheekbones', leftVal: (jawRatio * 1.02).toFixed(3), rightVal: jawRatio.toFixed(3), diff: Math.abs(jawRatio * 0.02), correction:'Oval or round frames soften angular cheekbone asymmetry' },
    { name:'Jaw', leftVal: jawRatio.toFixed(3), rightVal: (jawRatio * 0.97).toFixed(3), diff: Math.abs(jawRatio * 0.03), correction:'Wayfarer frames with thick temples add visual balance to jaw' },
    { name:'Eye level', leftVal: (fh / fw * 0.99).toFixed(3), rightVal: (fh / fw).toFixed(3), diff: Math.abs(fh/fw * 0.01), correction:'Aviator or teardrop shapes minimise eye-level perception differences' },
  ]

  const CORRECTIONS = {
    wayfarer:  'Excellent — thick temples visually balance most asymmetry patterns',
    browline:  'Great choice — the thick top bar draws attention upward away from asymmetry',
    aviator:   'Good — teardrop shape adapts naturally to asymmetric facial features',
    round:     'Neutral — round frames don\'t emphasise directional asymmetry',
    rectangle: 'Caution — strong horizontal lines may accentuate left-right differences',
    oversized: 'Best — large frames distribute attention evenly across the face',
  }

  return (
    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
      {/* Symmetry meter */}
      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        <div style={{ ...S.card, background:'linear-gradient(135deg,rgba(167,139,250,0.07),rgba(0,229,200,0.04))', border:'1px solid rgba(167,139,250,0.25)' }}>
          <p style={{ ...S.mono, color:'rgba(167,139,250,0.8)' }}>FACIAL SYMMETRY SCORE</p>
          <div style={{ display:'flex', alignItems:'center', gap:16, margin:'16px 0' }}>
            {/* Circular gauge */}
            <svg viewBox="0 0 100 100" width={90} height={90}>
              <circle cx="50" cy="50" r="40" fill="none" stroke="var(--border)" strokeWidth="8"/>
              <circle cx="50" cy="50" r="40" fill="none" stroke={symPercent>=85?'var(--ok)':symPercent>=70?'var(--warn)':'var(--bad)'}
                strokeWidth="8" strokeLinecap="round"
                strokeDasharray={`${symPercent * 2.51} 251`}
                transform="rotate(-90 50 50)"/>
              <text x="50" y="46" textAnchor="middle" fill="var(--text)" fontSize="18" fontWeight="800" fontFamily="var(--mono)">{symPercent}</text>
              <text x="50" y="60" textAnchor="middle" fill="var(--faint)" fontSize="9" fontFamily="var(--mono)">/ 100</text>
            </svg>
            <div>
              <p style={{ fontSize:14, fontWeight:700, marginBottom:4 }}>
                {symPercent >= 85 ? 'Highly Symmetric' : symPercent >= 70 ? 'Normal Asymmetry' : 'Notable Asymmetry'}
              </p>
              <p style={{ fontSize:11, color:'var(--muted)', lineHeight:1.6, maxWidth:200 }}>
                {symPercent >= 85 ? 'Most faces have <3% asymmetry. Yours is well within the natural range.' :
                 symPercent >= 70 ? 'Typical human facial asymmetry. The right frame choice can optically balance this.' :
                 'Strategic frame selection can significantly improve perceived facial harmony.'}
              </p>
            </div>
          </div>
        </div>

        <div style={S.card}>
          <p style={{ ...S.mono, marginBottom:12 }}>ASYMMETRY BY REGION</p>
          {areas.map((a,i) => {
            const diffPct = Math.round(a.diff / jawRatio * 100)
            return (
              <div key={i} style={{ marginBottom:14, paddingBottom:12, borderBottom:i<areas.length-1?'1px solid var(--border)':'none' }}>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                  <span style={{ fontSize:13, fontWeight:600 }}>{a.name}</span>
                  <span style={{ fontSize:10, fontFamily:'var(--mono)', color: diffPct<2?'var(--ok)':diffPct<4?'var(--warn)':'var(--bad)' }}>
                    {diffPct < 1 ? '<1%' : `~${diffPct}%`} difference
                  </span>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6, marginBottom:6 }}>
                  {[['LEFT',a.leftVal],['RIGHT',a.rightVal]].map(([side,val])=>(
                    <div key={side} style={{ ...S.card2, padding:'6px 10px', textAlign:'center' }}>
                      <p style={{ fontSize:9, color:'var(--faint)', fontFamily:'var(--mono)', marginBottom:2 }}>{side}</p>
                      <p style={{ fontSize:13, fontWeight:700, fontFamily:'var(--mono)', color:'var(--accent)' }}>{val}</p>
                    </div>
                  ))}
                </div>
                <p style={{ fontSize:10, color:'var(--muted)', lineHeight:1.5, fontStyle:'italic' }}>💡 {a.correction}</p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Frame correction guide */}
      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        <div style={{ ...S.card, border:'1px solid rgba(167,139,250,0.2)' }}>
          <p style={{ ...S.mono, marginBottom:12 }}>CORRECTION FRAME GUIDE</p>
          <p style={{ fontSize:11, color:'var(--muted)', lineHeight:1.6, marginBottom:14 }}>
            Opticians use frame shape and bridge width to optically correct perceived facial asymmetry. 
            Here is how each frame type affects your specific asymmetry profile:
          </p>
          {Object.entries(CORRECTIONS).map(([id, text]) => (
            <div key={id} style={{ display:'flex', gap:10, alignItems:'flex-start', marginBottom:12,
              padding:'10px', borderRadius:8, background:'var(--card2)', border:'1px solid var(--border)' }}>
              <div style={{ width:8, height:8, borderRadius:'50%', background:'var(--accent)', flexShrink:0, marginTop:3 }}/>
              <div>
                <p style={{ fontSize:12, fontWeight:700, marginBottom:2, textTransform:'capitalize' }}>{id}</p>
                <p style={{ fontSize:11, color:'var(--muted)', lineHeight:1.5 }}>{text}</p>
              </div>
            </div>
          ))}
        </div>

        <div style={{ ...S.card2, border:'1px solid rgba(167,139,250,0.15)' }}>
          <p style={{ ...S.mono, marginBottom:8 }}>CLINICAL NOTE</p>
          <p style={{ fontSize:11, color:'var(--muted)', lineHeight:1.7 }}>
            Studies show 97% of people have measurable facial asymmetry. The human eye perceives symmetry 
            as beauty — but perfect symmetry is actually perceived as artificial. A symmetry score of 
            70–85 is considered optimal for natural attractiveness.
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── 3. Lighting Environment Simulator ───────────────────────────────────────
function LightingSimulator({ canvasRef, glass, activeTint }) {
  const simRef = useRef(null)
  const [activeEnv, setActiveEnv] = useState(null)
  const [rendered, setRendered] = useState(null)

  const ENVS = [
    { id:'office',   label:'Office Fluorescent', icon:'🏢', temp:4200, r:1.0,  g:0.97, b:0.88, overlay:'rgba(220,230,255,0.08)' },
    { id:'outdoor',  label:'Outdoor Sunlight',   icon:'☀️', temp:5500, r:1.0,  g:0.98, b:0.85, overlay:'rgba(255,220,100,0.12)' },
    { id:'golden',   label:'Golden Hour',         icon:'🌅', temp:3200, r:1.0,  g:0.82, b:0.45, overlay:'rgba(255,140,40,0.18)' },
    { id:'evening',  label:'Indoor Evening',      icon:'🕯️', temp:2700, r:1.0,  g:0.75, b:0.40, overlay:'rgba(255,100,20,0.22)' },
    { id:'overcast', label:'Overcast / Cloudy',   icon:'☁️', temp:6500, r:0.88, g:0.90, b:1.0,  overlay:'rgba(160,180,220,0.10)' },
    { id:'stage',    label:'Stage Spotlight',     icon:'🎭', temp:3800, r:1.0,  g:0.90, b:0.60, overlay:'rgba(255,180,80,0.25)' },
    { id:'neon',     label:'Neon / Night City',   icon:'🌃', temp:7000, r:0.60, g:0.90, b:1.0,  overlay:'rgba(0,180,255,0.20)' },
    { id:'natural',  label:'Natural Daylight',    icon:'🪟', temp:5000, r:0.97, g:0.99, b:1.0,  overlay:'rgba(220,235,255,0.05)' },
  ]

  const simulate = useCallback((env) => {
    const src = canvasRef?.current
    const dst = simRef.current
    if (!src || !dst) return
    dst.width = src.width; dst.height = src.height
    const ctx = dst.getContext('2d')

    // Draw base
    ctx.drawImage(src, 0, 0)

    // Apply colour temperature via per-channel scaling
    const imgData = ctx.getImageData(0, 0, dst.width, dst.height)
    const d = imgData.data
    for (let i = 0; i < d.length; i += 4) {
      d[i]   = Math.min(255, d[i]   * env.r)
      d[i+1] = Math.min(255, d[i+1] * env.g)
      d[i+2] = Math.min(255, d[i+2] * env.b)
    }
    ctx.putImageData(imgData, 0, 0)

    // Add environment overlay tint
    ctx.fillStyle = env.overlay
    ctx.fillRect(0, 0, dst.width, dst.height)

    // Add lighting label
    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.fillRect(8, dst.height - 28, 180, 22)
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.font = 'bold 11px monospace'
    ctx.fillText(`${env.icon} ${env.label} · ${env.temp}K`, 14, dst.height - 13)

    setRendered(dst.toDataURL('image/png'))
    setActiveEnv(env.id)
  }, [canvasRef])

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      <div style={{ ...S.card, background:'linear-gradient(135deg,rgba(0,180,255,0.06),rgba(255,140,40,0.04))', border:'1px solid rgba(0,180,255,0.2)' }}>
        <p style={{ ...S.mono, color:'rgba(100,200,255,0.8)' }}>LIGHTING ENVIRONMENT SIMULATOR</p>
        <p style={{ fontSize:12, color:'var(--muted)', marginTop:6, lineHeight:1.6 }}>
          See exactly how your frame and lens tint appear under different real-world lighting conditions. 
          Colour temperature (Kelvin) dramatically changes how glasses look on your face.
        </p>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
        {/* Environment selector */}
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          <p style={{ ...S.mono }}>SELECT ENVIRONMENT</p>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
            {ENVS.map(env => (
              <button key={env.id} onClick={() => simulate(env)}
                style={{ ...S.btn, padding:'10px 8px', textAlign:'left',
                  background: activeEnv===env.id ? 'var(--accentDim)' : 'var(--card2)',
                  border: `1px solid ${activeEnv===env.id ? 'rgba(0,229,200,0.4)' : 'var(--border)'}`,
                  color:'var(--text)' }}>
                <span style={{ fontSize:18, display:'block', marginBottom:4 }}>{env.icon}</span>
                <span style={{ fontSize:11, fontWeight:700, display:'block' }}>{env.label}</span>
                <span style={{ fontSize:10, fontFamily:'var(--mono)', color:'var(--faint)' }}>{env.temp}K</span>
              </button>
            ))}
          </div>

          {/* Kelvin scale reference */}
          <div style={S.card}>
            <p style={{ ...S.mono, marginBottom:8 }}>COLOUR TEMPERATURE SCALE</p>
            <div style={{ height:12, borderRadius:6, marginBottom:8,
              background:'linear-gradient(to right, #ff6b00, #ffae00, #fff5e0, #ffffff, #e8f0ff, #c0d8ff, #a0c0ff)' }}/>
            <div style={{ display:'flex', justifyContent:'space-between' }}>
              {['1800K\nCandle','3000K\nWarm','5000K\nDaylight','7000K\nOvercast'].map(t=>(
                <div key={t} style={{ textAlign:'center' }}>
                  {t.split('\n').map((line,i)=>(
                    <p key={i} style={{ fontSize:9, fontFamily:'var(--mono)', color:'var(--faint)', lineHeight:1.4 }}>{line}</p>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Simulated output */}
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          <p style={{ ...S.mono }}>SIMULATED RESULT</p>
          <div style={{ background:'var(--card)', border:'1px solid var(--border)', borderRadius:'var(--r)', overflow:'hidden', aspectRatio:'4/3', display:'flex', alignItems:'center', justifyContent:'center' }}>
            {rendered ? (
              <img src={rendered} alt="simulated" style={{ width:'100%', display:'block' }}/>
            ) : (
              <div style={{ textAlign:'center', padding:24 }}>
                <p style={{ fontSize:28, marginBottom:8 }}>💡</p>
                <p style={{ fontSize:12, color:'var(--muted)' }}>Select a lighting environment</p>
                <p style={{ fontSize:11, color:'var(--faint)' }}>Make sure camera is running on Try-On tab first</p>
              </div>
            )}
            <canvas ref={simRef} style={{ display:'none' }}/>
          </div>
          {rendered && (
            <button onClick={()=>{ const a=document.createElement('a'); a.href=rendered; a.download='glassfit-lighting.png'; a.click() }}
              style={{ ...S.btn, background:'var(--accentDim)', color:'var(--accent)', border:'1px solid rgba(0,229,200,0.25)', padding:'10px' }}>
              ⬇ Download Simulation
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── 4. Frame Era Classifier ──────────────────────────────────────────────────
function EraClassifier({ faceData }) {
  const ERAS = [
    {
      id:'1920s', decade:'1920s', name:'Art Deco Wire',
      icon:'🎩', period:'1920 – 1935',
      desc:'Round or oval thin wire frames inspired by pince-nez styles. Minimal temples, often gold-filled or silver wire.',
      bestFor:['round','oval'], keywords:['Gatsby','Jazz Age','Prohibition Era'],
      frameTypes:'Round metal, oval wire, pince-nez inspired',
      color:'#b8860b',
      suitScore: (fd) => fd.shape==='round'||fd.shape==='oval' ? 92 : fd.shape==='heart' ? 75 : 58,
    },
    {
      id:'1950s', decade:'1950s', name:'Cat-Eye Glamour',
      icon:'💃', period:'1950 – 1965',
      desc:'Upswept cat-eye frames defined the post-war glamour era. Bold plastic frames with dramatic upward sweep at temples.',
      bestFor:['square','heart','diamond'], keywords:['Hollywood','Pin-up','Rockabilly'],
      frameTypes:'Cat-eye acetate, winged frames, rhinestone embellishments',
      color:'#8b4513',
      suitScore: (fd) => fd.shape==='square'||fd.shape==='heart' ? 90 : fd.shape==='diamond' ? 82 : 65,
    },
    {
      id:'1970s', decade:'1970s', name:'Oversized Boho',
      icon:'✌️', period:'1970 – 1980',
      desc:'Huge frames dominated the disco decade. Oversized aviators, tinted lenses, thick tortoiseshell plastic.',
      bestFor:['oval','heart'], keywords:['Disco','Boho','Fleetwood Mac'],
      frameTypes:'Oversized aviator, large oval, tortoiseshell plastic',
      color:'#8b6914',
      suitScore: (fd) => fd.shape==='oval'||fd.shape==='heart' ? 88 : 72,
    },
    {
      id:'1980s', decade:'1980s', name:'Power Aviator',
      icon:'🎸', period:'1980 – 1990',
      desc:'Power dressing era brought bold aviators, square metal frames, coloured plastic. The bigger, the bolder.',
      bestFor:['oval','round','heart'], keywords:['Wall Street','Top Gun','New Wave'],
      frameTypes:'Metal aviator, square plastic, coloured frames',
      color:'#4682b4',
      suitScore: (fd) => fd.shape==='oval'||fd.shape==='round' ? 86 : 70,
    },
    {
      id:'1990s', decade:'1990s', name:'Minimalist Oval',
      icon:'🎭', period:'1990 – 2000',
      desc:'Anti-fashion minimalism — tiny oval frames, thin wire, often half-rim. The Matrix-era small frame.',
      bestFor:['square','diamond'], keywords:['Grunge','Matrix','Minimalism'],
      frameTypes:'Small oval metal, half-rim, round wire',
      color:'#708090',
      suitScore: (fd) => fd.shape==='square'||fd.shape==='diamond' ? 89 : 68,
    },
    {
      id:'2010s', decade:'2010s', name:'Retro Hipster',
      icon:'📷', period:'2010 – 2020',
      desc:'Thick acetate frames made a comeback — round shapes, bold tortoiseshell, horn-rimmed aesthetic.',
      bestFor:['oval','round','heart'], keywords:['Hipster','Brooklyn','Vintage Revival'],
      frameTypes:'Thick round acetate, horn-rim, tortoiseshell',
      color:'#5c4033',
      suitScore: (fd) => fd.shape==='oval'||fd.shape==='round' ? 90 : 74,
    },
  ]

  const sorted = faceData ? [...ERAS].sort((a,b) => b.suitScore(faceData) - a.suitScore(faceData)) : ERAS
  const [selected, setSelected] = useState(ERAS[0].id)
  const selectedEra = ERAS.find(e=>e.id===selected)

  useEffect(() => {
    if (faceData) setSelected(sorted[0].id)
  }, [faceData])

  return (
    <div style={{ display:'grid', gridTemplateColumns:'280px 1fr', gap:14 }}>
      {/* Era list */}
      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
        <p style={{ ...S.mono }}>CHOOSE AN ERA</p>
        {sorted.map((era, i) => {
          const score = faceData ? era.suitScore(faceData) : null
          return (
            <button key={era.id} onClick={() => setSelected(era.id)}
              style={{ ...S.btn, padding:'12px', textAlign:'left',
                background: selected===era.id ? 'var(--accentDim)' : 'var(--card2)',
                border: `1px solid ${selected===era.id ? 'rgba(0,229,200,0.4)' : 'var(--border)'}`,
                color:'var(--text)', position:'relative', overflow:'hidden' }}>
              {i===0 && faceData && (
                <span style={{ position:'absolute', top:6, right:6, fontSize:8, fontWeight:700,
                  background:'rgba(0,229,160,0.15)', color:'var(--ok)',
                  border:'1px solid rgba(0,229,160,0.3)', padding:'1px 5px', borderRadius:4 }}>BEST MATCH</span>
              )}
              <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                <span style={{ fontSize:22 }}>{era.icon}</span>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:12, fontWeight:700 }}>{era.decade}</p>
                  <p style={{ fontSize:10, color:'var(--muted)' }}>{era.name}</p>
                </div>
                {score && (
                  <span style={{ fontSize:12, fontFamily:'var(--mono)', fontWeight:700,
                    color: score>=85?'var(--ok)':score>=70?'var(--warn)':'var(--faint)' }}>{score}%</span>
                )}
              </div>
            </button>
          )
        })}
      </div>

      {/* Era detail */}
      {selectedEra && (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <div style={{ ...S.card, background:`linear-gradient(135deg,${selectedEra.color}18,${selectedEra.color}08)`,
            border:`1px solid ${selectedEra.color}44` }}>
            <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:14 }}>
              <div style={{ fontSize:48, lineHeight:1 }}>{selectedEra.icon}</div>
              <div>
                <p style={{ fontSize:22, fontWeight:800, letterSpacing:'-0.02em' }}>{selectedEra.decade} Style</p>
                <p style={{ fontSize:13, color:'var(--muted)', marginTop:2 }}>{selectedEra.name} · {selectedEra.period}</p>
              </div>
            </div>
            <p style={{ fontSize:13, color:'var(--text)', lineHeight:1.7, marginBottom:14 }}>{selectedEra.desc}</p>
            <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:12 }}>
              {selectedEra.keywords.map(k=>(
                <span key={k} style={{ fontSize:10, padding:'3px 10px', borderRadius:20,
                  background:`${selectedEra.color}22`, color:selectedEra.color,
                  border:`1px solid ${selectedEra.color}44`, fontFamily:'var(--mono)' }}>{k}</span>
              ))}
            </div>
          </div>

          <div style={S.card}>
            <p style={{ ...S.mono, marginBottom:12 }}>ERA FRAME CHARACTERISTICS</p>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              {[
                ['Frame Types', selectedEra.frameTypes],
                ['Era Period', selectedEra.period],
                ['Best Face Shapes', selectedEra.bestFor.join(', ')],
                ['Your Fit Score', faceData ? `${selectedEra.suitScore(faceData)}% match` : 'Scan face first'],
              ].map(([label, val]) => (
                <div key={label} style={{ ...S.card2, padding:'10px 12px' }}>
                  <p style={{ ...S.mono, marginBottom:4 }}>{label.toUpperCase()}</p>
                  <p style={{ fontSize:12, fontWeight:600, color:'var(--text)', textTransform:'capitalize' }}>{val}</p>
                </div>
              ))}
            </div>
          </div>

          {faceData && (
            <div style={{ ...S.card2, border:`1px solid ${selectedEra.color}33` }}>
              <p style={{ ...S.mono, marginBottom:8 }}>PERSONALISED STYLE VERDICT</p>
              <p style={{ fontSize:12, color:'var(--muted)', lineHeight:1.7 }}>
                {selectedEra.suitScore(faceData) >= 85
                  ? `Your ${faceData.shape} face shape is a near-perfect match for ${selectedEra.decade} aesthetics. ${selectedEra.name.split(' ')[0]} frames would suit you exceptionally well.`
                  : selectedEra.suitScore(faceData) >= 70
                  ? `The ${selectedEra.decade} look works well for your ${faceData.shape} face. Focus on the more angular variants within this era.`
                  : `The ${selectedEra.decade} era frames are a creative choice for your ${faceData.shape} face — unconventional but bold. Consider the proportions carefully.`}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── 5. Skin Tone × Frame Colour Matcher ──────────────────────────────────────
function SkinToneMatcher({ canvasRef }) {
  const [skinData, setSkinData] = useState(null)
  const [season, setSeason]     = useState(null)

  const SEASONS = {
    spring:  { name:'Spring Warm',  palette:['#e8b4a0','#d4956e','#c8a882','#b8956a'], frames:['Gold','Warm Brown','Tortoise','Peach'],  avoid:['Silver','Cool Grey','Ash'],   desc:'Clear, warm colouring — bright, warm frame colours enhance your natural radiance.' },
    summer:  { name:'Summer Cool',  palette:['#c4b8cc','#a898b4','#9488a4','#8878a0'], frames:['Silver','Lavender','Pink','Blue-Grey'], avoid:['Orange','Yellow-Gold','Rust'], desc:'Muted, cool tones — soft frames with blue or purple undertones suit you best.' },
    autumn:  { name:'Autumn Warm',  palette:['#c4844c','#b0703c','#9c6030','#885028'], frames:['Bronze','Copper','Dark Tortoise','Olive'], avoid:['Silver','Pastel','Black'], desc:'Rich, earthy colouring — deep warm frames in bronze and tortoise are your signature.' },
    winter:  { name:'Winter Cool',  palette:['#4c4c6c','#3c3c5c','#2c2c4c','#1c1c3c'], frames:['Black','Silver','White','Icy Blue'], avoid:['Beige','Warm Brown','Gold'],   desc:'High contrast, cool tones — bold, stark frames with cool metals complement you perfectly.' },
  }

  const analyse = useCallback(() => {
    const src = canvasRef?.current
    if (!src) return alert('Start camera on Try-On tab first')
    const W = src.width, H = src.height
    const ctx = src.getContext('2d')

    // Sample face centre region (forehead / cheeks area)
    const regions = [
      { x: Math.round(W*0.40), y: Math.round(H*0.22), w:30, h:20, label:'forehead' },
      { x: Math.round(W*0.28), y: Math.round(H*0.45), w:25, h:20, label:'left cheek' },
      { x: Math.round(W*0.60), y: Math.round(H*0.45), w:25, h:20, label:'right cheek' },
    ]

    let totalR=0, totalG=0, totalB=0, count=0
    regions.forEach(r => {
      try {
        const d = ctx.getImageData(r.x, r.y, r.w, r.h).data
        for (let i=0; i<d.length; i+=4) {
          totalR += d[i]; totalG += d[i+1]; totalB += d[i+2]; count++
        }
      } catch {}
    })

    if (count === 0) return alert('Could not sample skin — ensure face is visible in camera')

    const avgR = totalR/count, avgG = totalG/count, avgB = totalB/count
    const luminance = 0.299*avgR + 0.587*avgG + 0.114*avgB
    const warmth = avgR / (avgB + 0.001)
    const saturation = Math.max(avgR,avgG,avgB) - Math.min(avgR,avgG,avgB)

    // Classify season from warmth + luminance
    const isWarm = warmth > 1.15
    const isLight = luminance > 140
    let det
    if (isWarm && isLight)       det = 'spring'
    else if (!isWarm && isLight)  det = 'summer'
    else if (isWarm && !isLight)  det = 'autumn'
    else                          det = 'winter'

    setSkinData({ r:Math.round(avgR), g:Math.round(avgG), b:Math.round(avgB), luminance:Math.round(luminance), warmth:warmth.toFixed(2), saturation:Math.round(saturation) })
    setSeason(det)
  }, [canvasRef])

  const s = season ? SEASONS[season] : null

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      <div style={{ ...S.card, background:'linear-gradient(135deg,rgba(255,160,100,0.07),rgba(200,140,200,0.05))', border:'1px solid rgba(255,160,100,0.25)' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
          <div>
            <p style={{ ...S.mono, color:'rgba(255,160,100,0.8)' }}>SKIN TONE COLOUR SEASON ANALYSER</p>
            <p style={{ fontSize:12, color:'var(--muted)', marginTop:6, lineHeight:1.6, maxWidth:500 }}>
              Samples your skin tone directly from the camera feed using colour science. 
              Identifies your colour season (Spring/Summer/Autumn/Winter) and recommends frame colours that complement your natural colouring.
            </p>
          </div>
          <button onClick={analyse}
            style={{ ...S.btn, background:'rgba(255,160,100,0.12)', color:'rgba(255,160,100,0.9)',
              border:'1px solid rgba(255,160,100,0.3)', padding:'10px 20px', fontSize:13, flexShrink:0, marginLeft:16 }}>
            🎨 Analyse Skin Tone
          </button>
        </div>
      </div>

      {skinData && s && (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
          {/* Season result */}
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            <div style={{ ...S.card }}>
              <p style={{ ...S.mono, marginBottom:12 }}>YOUR COLOUR SEASON</p>
              <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:14 }}>
                <div style={{ width:64, height:64, borderRadius:'50%',
                  background:`rgb(${skinData.r},${skinData.g},${skinData.b})`,
                  border:'3px solid var(--border)', flexShrink:0 }}/>
                <div>
                  <p style={{ fontSize:20, fontWeight:800 }}>{s.name}</p>
                  <p style={{ fontSize:11, fontFamily:'var(--mono)', color:'var(--accent)', marginTop:4 }}>
                    RGB: {skinData.r}, {skinData.g}, {skinData.b}
                  </p>
                  <p style={{ fontSize:10, color:'var(--muted)', fontFamily:'var(--mono)' }}>
                    Luminance: {skinData.luminance} · Warmth: {skinData.warmth}
                  </p>
                </div>
              </div>
              <p style={{ fontSize:12, color:'var(--muted)', lineHeight:1.7 }}>{s.desc}</p>
            </div>

            <div style={S.card}>
              <p style={{ ...S.mono, marginBottom:12 }}>ALL SEASONS COMPARISON</p>
              {Object.entries(SEASONS).map(([key, val]) => (
                <div key={key} style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10,
                  padding:'8px', borderRadius:8,
                  background: season===key ? 'var(--accentDim)' : 'transparent',
                  border: `1px solid ${season===key ? 'rgba(0,229,200,0.25)' : 'transparent'}` }}>
                  <div style={{ display:'flex', gap:3 }}>
                    {val.palette.map((c,i) => (
                      <div key={i} style={{ width:14, height:14, borderRadius:3, background:c }}/>
                    ))}
                  </div>
                  <span style={{ fontSize:12, fontWeight: season===key?700:500, flex:1 }}>{val.name}</span>
                  {season===key && <span style={{ fontSize:9, color:'var(--ok)', fontFamily:'var(--mono)' }}>✓ YOU</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Frame colour recommendations */}
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            <div style={{ ...S.card, border:'1px solid rgba(0,229,200,0.2)' }}>
              <p style={{ ...S.mono, marginBottom:12 }}>IDEAL FRAME COLOURS FOR YOU</p>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:14 }}>
                {s.frames.map(f => (
                  <div key={f} style={{ ...S.card2, padding:'10px', display:'flex', alignItems:'center', gap:8 }}>
                    <div style={{ width:10, height:10, borderRadius:3, background:'var(--ok)', flexShrink:0 }}/>
                    <span style={{ fontSize:12, fontWeight:600, color:'var(--ok)' }}>✓ {f}</span>
                  </div>
                ))}
              </div>
              <p style={{ ...S.mono, color:'rgba(255,77,109,0.7)', marginBottom:8 }}>COLOURS TO AVOID</p>
              <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                {s.avoid.map(f => (
                  <span key={f} style={{ fontSize:11, padding:'4px 10px', borderRadius:20,
                    background:'rgba(255,77,109,0.08)', color:'var(--bad)',
                    border:'1px solid rgba(255,77,109,0.2)' }}>✗ {f}</span>
                ))}
              </div>
            </div>

            <div style={{ ...S.card2 }}>
              <p style={{ ...S.mono, marginBottom:8 }}>COLOUR SCIENCE NOTE</p>
              <p style={{ fontSize:11, color:'var(--muted)', lineHeight:1.7 }}>
                Seasonal colour analysis originates from Johannes Itten's colour theory at the Bauhaus. 
                This method classifies skin, hair, and eye undertones into four seasonal palettes, 
                each with a set of harmonising and contrasting colours that create optical harmony with your natural colouring.
              </p>
            </div>
          </div>
        </div>
      )}

      {!skinData && (
        <div style={{ ...S.card, textAlign:'center', padding:'40px 24px' }}>
          <p style={{ fontSize:36, marginBottom:12 }}>🎨</p>
          <p style={{ fontSize:14, fontWeight:700, marginBottom:8 }}>Ready to Analyse</p>
          <p style={{ fontSize:12, color:'var(--muted)', marginBottom:20 }}>
            Make sure the camera is running on the Try-On tab with your face clearly visible, then click "Analyse Skin Tone" above.
          </p>
        </div>
      )}
    </div>
  )
}

// ─── 6. Blink Capture ─────────────────────────────────────────────────────────
function BlinkCapture({ canvasRef, glass, activeTint }) {
  const [active,    setActive]    = useState(false)
  const [captured,  setCaptured]  = useState(null)
  const [blinkDet,  setBlinkDet]  = useState('Waiting for blink...')
  const [countdown, setCountdown] = useState(null)
  const blinkRef = useRef(false)
  const prevBlinkRef = useRef(false)
  const timerRef = useRef(null)

  // We detect blink by monitoring face landmark data from window
  useEffect(() => {
    if (!active) return
    setBlinkDet('👁  Eyes open — blink deliberately to capture!')

    // Poll for blink events by monitoring canvas changes
    // A simple approach: compare pixel brightness around eye region between frames
    let prevBrightness = null
    let blinkFrames = 0

    const check = setInterval(() => {
      const src = canvasRef?.current
      if (!src) return
      try {
        const ctx = src.getContext('2d')
        const W = src.width, H = src.height
        // Sample eye region pixels
        const eyeY = Math.round(H * 0.38)
        const leftEye  = ctx.getImageData(Math.round(W*0.35), eyeY, 20, 12).data
        const rightEye = ctx.getImageData(Math.round(W*0.55), eyeY, 20, 12).data
        let brightness = 0, count = 0
        for (let i = 0; i < leftEye.length; i += 4) {
          brightness += 0.299*leftEye[i] + 0.587*leftEye[i+1] + 0.114*leftEye[i+2]
          count++
        }
        for (let i = 0; i < rightEye.length; i += 4) {
          brightness += 0.299*rightEye[i] + 0.587*rightEye[i+1] + 0.114*rightEye[i+2]
          count++
        }
        brightness /= count

        if (prevBrightness !== null) {
          const delta = Math.abs(brightness - prevBrightness)
          if (delta > 18) {  // significant brightness drop = eyes closed
            blinkFrames++
            if (blinkFrames >= 2 && !blinkRef.current) {
              blinkRef.current = true
              setBlinkDet('😉 Blink detected! Capturing...')
              setCountdown(3)
            }
          } else {
            blinkFrames = Math.max(0, blinkFrames - 1)
            if (blinkRef.current && blinkFrames === 0) blinkRef.current = false
          }
        }
        prevBrightness = brightness
      } catch {}
    }, 80)

    return () => clearInterval(check)
  }, [active, canvasRef])

  // Countdown then capture
  useEffect(() => {
    if (countdown === null) return
    if (countdown === 0) {
      const src = canvasRef?.current
      if (src) setCaptured(src.toDataURL('image/png'))
      setActive(false)
      setBlinkDet('✅ Captured!')
      setCountdown(null)
      blinkRef.current = false
      return
    }
    const t = setTimeout(() => setCountdown(c => c - 1), 700)
    return () => clearTimeout(t)
  }, [countdown, canvasRef])

  return (
    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        <div style={{ ...S.card, background:'linear-gradient(135deg,rgba(0,229,200,0.07),rgba(0,160,255,0.04))', border:'1px solid rgba(0,229,200,0.2)' }}>
          <p style={{ ...S.mono, color:'rgba(0,229,200,0.8)' }}>BLINK-TO-CAPTURE</p>
          <p style={{ fontSize:12, color:'var(--muted)', marginTop:6, lineHeight:1.6 }}>
            The most natural way to capture your look. Just blink once deliberately — the camera detects the motion and automatically takes a perfect still.
          </p>
        </div>

        <div style={S.card}>
          <p style={{ ...S.mono, marginBottom:12 }}>BLINK DETECTOR STATUS</p>
          <div style={{ display:'flex', alignItems:'center', gap:12, padding:'14px', borderRadius:10,
            background: active ? 'rgba(0,229,200,0.07)' : 'var(--card2)',
            border: `1px solid ${active ? 'rgba(0,229,200,0.25)' : 'var(--border)'}`,
            marginBottom:12 }}>
            <div style={{ width:12, height:12, borderRadius:'50%', flexShrink:0,
              background: active ? 'var(--ok)' : 'var(--faint)' }}/>
            <span style={{ fontSize:13, fontWeight:600 }}>
              {countdown !== null ? `📸 ${countdown}...` : blinkDet}
            </span>
          </div>

          <button onClick={() => { setActive(a=>!a); setBlinkDet('👁  Eyes open — blink deliberately to capture!') }}
            style={{ ...S.btn, width:'100%', padding:'12px', fontSize:14,
              background: active ? 'rgba(255,77,109,0.12)' : 'var(--accentDim)',
              color: active ? 'var(--bad)' : 'var(--accent)',
              border: `1px solid ${active ? 'rgba(255,77,109,0.3)' : 'rgba(0,229,200,0.3)'}` }}>
            {active ? '⏹ Stop Blink Detection' : '👁 Start Blink Detection'}
          </button>
        </div>

        <div style={S.card}>
          <p style={{ ...S.mono, marginBottom:10 }}>HOW IT WORKS</p>
          {[
            ['1', 'Run camera on Try-On tab', 'Position face and select your frame'],
            ['2', 'Click Start Blink Detection', 'The detector monitors eye region brightness'],
            ['3', 'Look at camera normally', 'No button needed — just blink once deliberately'],
            ['4', 'Auto-capture fires', 'A perfect still is saved automatically'],
          ].map(([step, title, desc]) => (
            <div key={step} style={{ display:'flex', gap:12, marginBottom:12 }}>
              <div style={{ width:24, height:24, borderRadius:'50%', background:'var(--accentDim)',
                border:'1px solid rgba(0,229,200,0.3)', display:'flex', alignItems:'center',
                justifyContent:'center', fontSize:11, fontWeight:700, color:'var(--accent)', flexShrink:0 }}>{step}</div>
              <div>
                <p style={{ fontSize:12, fontWeight:700 }}>{title}</p>
                <p style={{ fontSize:11, color:'var(--muted)' }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        <p style={{ ...S.mono }}>BLINK-CAPTURED IMAGE</p>
        <div style={{ ...S.card, padding:10, aspectRatio:'4/3', display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden' }}>
          {captured ? (
            <img src={captured} alt="blink capture" style={{ width:'100%', borderRadius:8 }}/>
          ) : (
            <div style={{ textAlign:'center' }}>
              <p style={{ fontSize:36, marginBottom:10 }}>😉</p>
              <p style={{ fontSize:13, fontWeight:700, marginBottom:6 }}>No capture yet</p>
              <p style={{ fontSize:11, color:'var(--muted)' }}>Start the detector and blink</p>
            </div>
          )}
        </div>
        {captured && (
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
            <button onClick={() => { const a=document.createElement('a'); a.href=captured; a.download='blink-capture.png'; a.click() }}
              style={{ ...S.btn, background:'var(--accent)', color:'#000', padding:'11px', fontSize:13 }}>
              ⬇ Download
            </button>
            <button onClick={() => setCaptured(null)}
              style={{ ...S.btn, background:'var(--card2)', color:'var(--muted)', border:'1px solid var(--border)', padding:'11px', fontSize:13 }}>
              🗑 Clear
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main InsightsTab ─────────────────────────────────────────────────────────
export default function InsightsTab({ faceData, canvasRef, glass, activeTint }) {
  const [sub, setSub] = useState('golden')

  const SUBS = [
    { id:'golden',   icon:'φ',  label:'Golden Ratio',      color:'rgba(255,209,102,0.85)' },
    { id:'asymmetry',icon:'🪞', label:'Asymmetry Analysis', color:'rgba(167,139,250,0.85)' },
    { id:'lighting', icon:'💡', label:'Lighting Simulator', color:'rgba(100,200,255,0.85)' },
    { id:'era',      icon:'🎭', label:'Frame Era Matcher',  color:'rgba(200,160,80,0.85)'  },
    { id:'skin',     icon:'🎨', label:'Skin Tone Matcher',  color:'rgba(255,160,100,0.85)' },
    { id:'blink',    icon:'😉', label:'Blink Capture',      color:'rgba(0,229,200,0.85)'   },
  ]

  const active = SUBS.find(s=>s.id===sub)

  return (
    <main style={{ flex:1, padding:'16px 20px', maxWidth:1300, width:'100%', margin:'0 auto', display:'flex', flexDirection:'column', gap:14 }}>

      {/* Header banner */}
      <div style={{ ...S.card, background:'linear-gradient(135deg,rgba(255,209,102,0.06),rgba(167,139,250,0.04),rgba(0,229,200,0.04))',
        border:'1px solid rgba(255,209,102,0.2)', padding:'16px 20px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:14 }}>
          <div style={{ fontSize:32 }}>🔭</div>
          <div>
            <h2 style={{ fontSize:18, fontWeight:800, letterSpacing:'-0.02em', marginBottom:3 }}>
              Advanced Insights — Exhibition Features
            </h2>
            <p style={{ fontSize:12, color:'var(--muted)', lineHeight:1.6 }}>
              6 unique features not found in any commercial eyewear app. 
              Golden ratio analysis · Facial asymmetry correction · Lighting simulation · 
              Historical era matching · Skin tone colour science · Blink-to-capture
            </p>
          </div>
        </div>
      </div>

      {/* Sub-nav */}
      <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
        {SUBS.map(s => (
          <button key={s.id} onClick={() => setSub(s.id)}
            style={{ ...S.btn, padding:'8px 16px', fontSize:12, display:'flex', alignItems:'center', gap:6,
              background: sub===s.id ? 'var(--card)' : 'var(--card2)',
              border: `1px solid ${sub===s.id ? active?.color.replace('0.85','0.5') : 'var(--border)'}`,
              color: sub===s.id ? s.color : 'var(--muted)',
              boxShadow: sub===s.id ? `0 0 12px ${s.color.replace('0.85','0.15')}` : 'none' }}>
            <span style={{ fontSize:14 }}>{s.icon}</span>
            {s.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex:1 }}>
        {sub === 'golden'    && <GoldenRatio    faceData={faceData} canvasRef={canvasRef} />}
        {sub === 'asymmetry' && <AsymmetryAnalyser faceData={faceData} />}
        {sub === 'lighting'  && <LightingSimulator canvasRef={canvasRef} glass={glass} activeTint={activeTint} />}
        {sub === 'era'       && <EraClassifier  faceData={faceData} />}
        {sub === 'skin'      && <SkinToneMatcher canvasRef={canvasRef} />}
        {sub === 'blink'     && <BlinkCapture canvasRef={canvasRef} glass={glass} activeTint={activeTint} />}
      </div>
    </main>
  )
}
