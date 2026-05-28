// ─── GlassFit PRO — Full Database Layer ─────────────────────────────────────
// Storage: localStorage (browser-native, no server needed for FYP demo)
// All data namespaced under 'gf_' prefix

const PREFIX = 'gf_'

function read(key) {
  try { return JSON.parse(localStorage.getItem(PREFIX + key)) } catch { return null }
}
function write(key, val) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(val)) } catch {}
}
function remove(key) {
  try { localStorage.removeItem(PREFIX + key) } catch {}
}

// ─── User email registry ─────────────────────────────────────────────────────
function getEmailList() { return read('email_list') || [] }
function addToEmailList(email) {
  const list = getEmailList()
  if (!list.includes(email)) write('email_list', [...list, email])
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export function getCurrentUser() {
  const email = localStorage.getItem(PREFIX + 'current')
  if (!email) return null
  return read('user_' + email)
}

export function getAllUsers() {
  return getEmailList().map(e => {
    const u = read('user_' + e)
    return u ? { ...u, password: undefined } : null
  }).filter(Boolean)
}

export function loginUser({ email, password }) {
  const user = read('user_' + email)
  if (!user) return { error: 'No account found. Please register.' }
  if (user.password !== password) return { error: 'Incorrect password.' }
  localStorage.setItem(PREFIX + 'current', email)
  return { user }
}

export function registerUser({ name, email, password }) {
  if (read('user_' + email)) return { error: 'Email already registered.' }
  const user = {
    id: Date.now(), name, email, password, isAdmin: false,
    createdAt: new Date().toISOString(),
    tryOnHistory: [], faceScan: null, recommendations: [],
    wishlist: [], lastSeen: new Date().toISOString(),
    savedReports: [],
  }
  write('user_' + email, user)
  addToEmailList(email)
  localStorage.setItem(PREFIX + 'current', email)
  return { user }
}

export function logoutUser() {
  localStorage.removeItem(PREFIX + 'current')
}

export function saveUser(user) {
  write('user_' + user.email, user)
  return user
}

// ─── Face scan ────────────────────────────────────────────────────────────────
export function saveFaceScan({ userId, faceData }) {
  const email = localStorage.getItem(PREFIX + 'current')
  if (!email) return
  const user = read('user_' + email)
  if (!user) return
  user.faceScan = { ...faceData, scannedAt: new Date().toISOString() }
  write('user_' + email, user)
}

// ─── Try-on history (with alignment score) ───────────────────────────────────
export function saveTryOn({ userId, glassId, glassName, alignmentScore }) {
  const email = localStorage.getItem(PREFIX + 'current')
  if (!email) return
  const user = read('user_' + email)
  if (!user) return
  const entry = {
    glassId, glassName,
    alignmentScore: alignmentScore ?? null,
    triedAt: new Date().toISOString()
  }
  user.tryOnHistory = [entry, ...(user.tryOnHistory || [])].slice(0, 100)
  write('user_' + email, user)
}

export function saveRecommendations({ userId, recommendations }) {
  const email = localStorage.getItem(PREFIX + 'current')
  if (!email) return
  const user = read('user_' + email)
  if (!user) return
  user.recommendations = recommendations
  write('user_' + email, user)
}

// ─── Wishlist ─────────────────────────────────────────────────────────────────
export function toggleWishlist(glassId) {
  const email = localStorage.getItem(PREFIX + 'current')
  if (!email) return []
  const user = read('user_' + email)
  if (!user) return []
  const wl = user.wishlist || []
  user.wishlist = wl.includes(glassId) ? wl.filter(id => id !== glassId) : [...wl, glassId]
  write('user_' + email, user)
  return user.wishlist
}

// ─── Notifications ────────────────────────────────────────────────────────────
export function markProfileSeen() {
  const email = localStorage.getItem(PREFIX + 'current')
  if (!email) return
  const user = read('user_' + email)
  if (!user) return
  user.lastSeen = new Date().toISOString()
  write('user_' + email, user)
}

export function getUnseenCount() {
  const email = localStorage.getItem(PREFIX + 'current')
  if (!email) return 0
  const user = read('user_' + email)
  if (!user) return 0
  const lastSeen = user.lastSeen ? new Date(user.lastSeen) : new Date(0)
  return (user.tryOnHistory || []).filter(h => new Date(h.triedAt) > lastSeen).length
}

// ─── Analysis Reports (saved to user profile) ────────────────────────────────
export function saveReport(report) {
  const email = localStorage.getItem(PREFIX + 'current')
  if (!email) return null
  const user = read('user_' + email)
  if (!user) return null
  const entry = {
    id: Date.now(),
    generatedAt: new Date().toISOString(),
    ...report,
  }
  user.savedReports = [entry, ...(user.savedReports || [])].slice(0, 20)
  write('user_' + email, user)
  return entry
}

export function getSavedReports() {
  const email = localStorage.getItem(PREFIX + 'current')
  if (!email) return []
  const user = read('user_' + email)
  return user?.savedReports || []
}

// ─── Download HTML analysis report ───────────────────────────────────────────
export function downloadAnalysisReport(reportData) {
  const { user, faceData, alignment, topFrames, frameSize, ipd_mm } = reportData
  const now = new Date().toLocaleString()
  const ecomPayload = {
    userId: user?.id,
    userName: user?.name,
    faceShape: faceData?.shape,
    ipd_mm: ipd_mm,
    frameSize: frameSize,
    recommendedFrames: (topFrames || []).slice(0, 3).map(f => ({ id: f.id, name: f.name, fitScore: f.fitScore, price: f.price })),
    alignmentScore: alignment?.score,
    generatedAt: now,
  }
  const partners = [
    { name:'Lenskart',    url:'https://www.lenskart.com/eyeglasses.html', color:'#e44d26', logo:'🛍️' },
    { name:'Specsmakers', url:'https://www.specsmakers.in',                color:'#2563eb', logo:'👓' },
    { name:'Titan Eye+',  url:'https://www.titaneyeplus.com',              color:'#7c3aed', logo:'💎' },
    { name:'Coolwinks',   url:'https://www.coolwinks.com',                 color:'#0891b2', logo:'🕶️' },
  ]
  const topFrame = topFrames?.[0]
  const scoreColor = alignment?.score >= 80 ? '#00e5a0' : alignment?.score >= 55 ? '#ffd166' : '#ff4d6d'
  const shapeDescs = {
    oval:'Balanced proportions — most frames suit you', round:'Angular frames add definition',
    square:'Round frames soften strong features', heart:'Round/oval frames balance wide forehead',
    diamond:'Cat-eye and oval frames complement cheekbones',
  }
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>GlassFit PRO — Face Analysis Report</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Segoe UI',system-ui,sans-serif;background:#07090f;color:#eef0f4;padding:0}
  .page{max-width:900px;margin:0 auto;padding:36px 24px}
  .header{display:flex;align-items:center;justify-content:space-between;margin-bottom:36px;padding-bottom:20px;border-bottom:1px solid rgba(255,255,255,0.07)}
  .brand{display:flex;align-items:center;gap:10px}
  .brand-icon{font-size:28px}
  .brand-title{font-size:22px;font-weight:800;letter-spacing:-0.02em}
  .brand-sub{font-size:10px;color:#00e5c8;font-family:monospace;letter-spacing:0.12em;margin-top:2px}
  .meta{text-align:right;font-size:11px;color:#7a8494;line-height:1.8}
  .meta strong{color:#eef0f4}
  .section-title{font-size:10px;font-family:monospace;letter-spacing:0.14em;color:#3a4050;margin-bottom:14px;text-transform:uppercase}
  .grid3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin-bottom:20px}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px}
  .card{background:#131820;border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:20px}
  .card-accent{background:linear-gradient(135deg,#0f1a2e 0%,#131820 100%);border-color:rgba(0,229,200,0.15)}
  .metric-label{font-size:10px;font-family:monospace;letter-spacing:0.12em;color:#3a4050;margin-bottom:6px}
  .metric-value{font-size:32px;font-weight:800;font-family:monospace;letter-spacing:-0.02em}
  .metric-sub{font-size:11px;color:#7a8494;margin-top:5px}
  .row{display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid rgba(255,255,255,0.05);font-size:12px}
  .row:last-child{border-bottom:none}
  .row-label{color:#7a8494}
  .row-value{font-family:monospace;font-weight:700;color:#00e5c8}
  .badge{font-size:10px;padding:3px 9px;border-radius:5px;font-family:monospace;font-weight:700;background:rgba(0,0,0,0.3)}
  .ok{color:#00e5a0}.warn{color:#ffd166}.bad{color:#ff4d6d}
  .bar-wrap{display:flex;align-items:center;gap:10px}
  .bar-bg{flex:1;height:5px;background:rgba(255,255,255,0.07);border-radius:3px;overflow:hidden}
  .bar-fill{height:100%;border-radius:3px}
  .rank-row{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid rgba(255,255,255,0.05)}
  .rank-num{font-size:13px;font-weight:800;font-family:monospace;color:#3a4050;width:22px}
  .rank-name{flex:1;font-size:13px;font-weight:600}
  .partner-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px}
  .partner-card{border-radius:12px;padding:16px;border:1px solid rgba(255,255,255,0.07);display:flex;flex-direction:column;gap:8px}
  .partner-name{font-size:14px;font-weight:700}
  .partner-tag{font-size:10px;font-family:monospace;color:#7a8494;letter-spacing:0.08em}
  .partner-btn{display:inline-block;padding:8px 14px;border-radius:8px;font-size:12px;font-weight:700;text-decoration:none;color:#000;margin-top:4px;text-align:center}
  .json-box{background:#0a0d14;border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:16px;font-family:monospace;font-size:11px;color:#7a8494;line-height:1.8;overflow:auto;white-space:pre}
  .score-ring{width:80px;height:80px;position:relative;display:inline-flex;align-items:center;justify-content:center}
  .score-ring svg{position:absolute;top:0;left:0;transform:rotate(-90deg)}
  .score-ring-num{font-size:20px;font-weight:800;font-family:monospace;z-index:1}
  .top-frame-banner{background:linear-gradient(135deg,rgba(0,229,200,0.08),rgba(0,229,200,0.02));border:1px solid rgba(0,229,200,0.2);border-radius:14px;padding:20px;margin-bottom:20px;display:flex;align-items:center;gap:20px}
  .tfb-label{font-size:10px;font-family:monospace;letter-spacing:0.12em;color:#00e5c8;margin-bottom:4px}
  .tfb-name{font-size:20px;font-weight:800}
  .tfb-brand{font-size:12px;color:#7a8494;margin-top:2px}
  .tfb-price{font-size:16px;font-weight:700;font-family:monospace;color:#00e5c8;margin-top:6px}
  .tfb-score{font-size:36px;font-weight:800;font-family:monospace}
  .footer{margin-top:32px;text-align:center;font-size:10px;color:#3a4050;font-family:monospace;line-height:2;padding-top:20px;border-top:1px solid rgba(255,255,255,0.05)}
  @media print{body{background:#fff;color:#000}.card{border:1px solid #e0e0e0;background:#fafafa}}
</style>
</head>
<body>
<div class="page">

  <!-- Header -->
  <div class="header">
    <div class="brand">
      <div class="brand-icon">👓</div>
      <div>
        <div class="brand-title">GlassFit PRO</div>
        <div class="brand-sub">FACE ANALYSIS REPORT</div>
      </div>
    </div>
    <div class="meta">
      <div>User: <strong>${user?.name || 'Anonymous'}</strong></div>
      <div>Email: <strong>${user?.email || '—'}</strong></div>
      <div>Generated: ${now}</div>
    </div>
  </div>

  <!-- Top 3 KPIs -->
  <div class="grid3" style="margin-bottom:20px">
    <div class="card card-accent">
      <div class="metric-label">FACE SHAPE</div>
      <div class="metric-value" style="font-size:24px;color:#00e5c8;text-transform:capitalize">${faceData?.shape || '—'}</div>
      <div class="metric-sub">${shapeDescs[faceData?.shape] || 'Detected via MediaPipe FaceMesh'}</div>
    </div>
    <div class="card card-accent">
      <div class="metric-label">FRAME SIZE</div>
      <div class="metric-value" style="color:#00e5c8">${frameSize || '—'}</div>
      <div class="metric-sub">Pupillary distance: ~${ipd_mm || '—'}mm</div>
    </div>
    <div class="card card-accent" style="display:flex;flex-direction:column;align-items:flex-start">
      <div class="metric-label">ALIGNMENT SCORE</div>
      <div class="metric-value" style="color:${scoreColor}">${alignment?.score != null ? alignment.score + '%' : '—'}</div>
      <div class="metric-sub">${alignment?.score >= 80 ? '✓ Optimal scan quality' : alignment?.score >= 55 ? '⚠ Minor adjustments recommended' : '✗ Rescan for better results'}</div>
    </div>
  </div>

  ${topFrame ? `<!-- Top Frame Banner -->
  <div class="top-frame-banner">
    <div style="flex:1">
      <div class="tfb-label">TOP RECOMMENDED FRAME</div>
      <div class="tfb-name">${topFrame.name}</div>
      <div class="tfb-brand">${topFrame.brand || ''}</div>
      <div class="tfb-price">${topFrame.price}</div>
    </div>
    <div style="text-align:center">
      <div style="font-size:10px;font-family:monospace;color:#7a8494;margin-bottom:4px">FIT SCORE</div>
      <div class="tfb-score" style="color:${topFrame.fitScore>=70?'#00e5a0':topFrame.fitScore>=50?'#ffd166':'#ff4d6d'}">${topFrame.fitScore}%</div>
    </div>
  </div>` : ''}

  <!-- Measurements + Rankings -->
  <div class="grid2">
    <div class="card">
      <div class="section-title">Facial Measurements (Estimated)</div>
      ${[
        ['Face Width',       faceData ? Math.round(faceData.fw * 0.264583 * 2.2) + ' mm' : '—'],
        ['Face Height',      faceData ? Math.round(faceData.fh * 0.264583 * 2.2) + ' mm' : '—'],
        ['Pupillary Dist.',  ipd_mm ? ipd_mm + ' mm' : '—'],
        ['Elongation (H/W)', faceData ? (faceData.fh/faceData.fw).toFixed(3) : '—'],
        ['Jaw Ratio',        faceData ? faceData.jawRatio.toFixed(3) : '—'],
        ['Brow Ratio',       faceData ? faceData.browRatio.toFixed(3) : '—'],
      ].map(([l,v]) => `<div class="row"><span class="row-label">${l}</span><span class="row-value">${v}</span></div>`).join('')}
    </div>
    <div class="card">
      <div class="section-title">Frame Fit Ranking</div>
      ${(topFrames || []).slice(0,6).map((f,i) => {
        const sc = f.fitScore >= 70 ? '#00e5a0' : f.fitScore >= 50 ? '#ffd166' : '#ff4d6d'
        return `<div class="rank-row">
          <span class="rank-num">#${i+1}</span>
          <span class="rank-name">${f.name}</span>
          <div class="bar-wrap" style="width:110px">
            <div class="bar-bg"><div class="bar-fill" style="width:${f.fitScore}%;background:${sc}"></div></div>
            <span class="badge" style="color:${sc}">${f.fitScore}%</span>
          </div>
        </div>`
      }).join('')}
    </div>
  </div>

  <!-- Alignment Checks -->
  <div class="card" style="margin-bottom:20px">
    <div class="section-title">Alignment Quality Checks</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 24px">
    ${alignment ? Object.entries(alignment.checks).map(([k,v]) => {
      const label = k.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase())
      const cls = v>=0.65?'ok':v>=0.35?'warn':'bad'
      const status = v>=0.65?'PASS':v>=0.35?'FAIR':'FAIL'
      const barColor = v>=0.65?'#00e5a0':v>=0.35?'#ffd166':'#ff4d6d'
      return `<div class="row">
        <span class="row-label">${label}</span>
        <div class="bar-wrap" style="width:130px">
          <div class="bar-bg"><div class="bar-fill" style="width:${Math.round(v*100)}%;background:${barColor}"></div></div>
          <span class="badge ${cls}">${status}</span>
        </div>
      </div>`
    }).join('') : '<p style="color:#3a4050;font-family:monospace;font-size:12px;padding:8px 0">No alignment data captured</p>'}
    </div>
  </div>

  <!-- E-Commerce Partner Links -->
  <div style="margin-bottom:8px"><div class="section-title">Shop Your Recommended Frame — Partner Stores</div></div>
  <div class="partner-grid" style="margin-bottom:20px">
    <div class="partner-card" style="background:linear-gradient(135deg,rgba(228,77,38,0.08),rgba(228,77,38,0.02));border-color:rgba(228,77,38,0.2)">
      <div style="font-size:22px">🛍️</div>
      <div class="partner-name">Lenskart</div>
      <div class="partner-tag">INDIA'S LARGEST EYEWEAR PLATFORM</div>
      <a href="https://www.lenskart.com/eyeglasses.html?frame_shape=${faceData?.shape || ''}" class="partner-btn" style="background:#e44d26">Shop ${topFrame?.name || 'Frames'} →</a>
    </div>
    <div class="partner-card" style="background:linear-gradient(135deg,rgba(37,99,235,0.08),rgba(37,99,235,0.02));border-color:rgba(37,99,235,0.2)">
      <div style="font-size:22px">👓</div>
      <div class="partner-name">Specsmakers</div>
      <div class="partner-tag">BEST VALUE EYEWEAR IN SOUTH INDIA</div>
      <a href="https://www.specsmakers.in/eyeglasses" class="partner-btn" style="background:#2563eb">Browse Collection →</a>
    </div>
    <div class="partner-card" style="background:linear-gradient(135deg,rgba(124,58,237,0.08),rgba(124,58,237,0.02));border-color:rgba(124,58,237,0.2)">
      <div style="font-size:22px">💎</div>
      <div class="partner-name">Titan Eye+</div>
      <div class="partner-tag">PREMIUM FRAMES & PRESCRIPTION LENSES</div>
      <a href="https://www.titaneyeplus.com/eyeglasses" class="partner-btn" style="background:#7c3aed">Explore Premium →</a>
    </div>
    <div class="partner-card" style="background:linear-gradient(135deg,rgba(8,145,178,0.08),rgba(8,145,178,0.02));border-color:rgba(8,145,178,0.2)">
      <div style="font-size:22px">🕶️</div>
      <div class="partner-name">Coolwinks</div>
      <div class="partner-tag">TRENDY STYLES AT GREAT PRICES</div>
      <a href="https://www.coolwinks.com/eyeglasses" class="partner-btn" style="background:#0891b2">Discover Styles →</a>
    </div>
  </div>

  <!-- E-Commerce JSON payload -->
  <div class="card" style="margin-bottom:20px">
    <div class="section-title">E-Commerce Integration Payload (JSON API)</div>
    <p style="font-size:11px;color:#7a8494;margin-bottom:12px">This payload can be sent to any eyewear e-commerce API to power personalised recommendations based on the user's face profile.</p>
    <div class="json-box">${JSON.stringify(ecomPayload, null, 2).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div>
  </div>

  <div class="footer">
    GlassFit PRO &nbsp;·&nbsp; Face Analysis powered by MediaPipe FaceMesh (468 landmarks) &nbsp;·&nbsp; ${now}<br>
    This report is for reference only. Actual frame fit may vary.
  </div>
</div>
</body></html>`

  const blob = new Blob([html], { type: 'text/html' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `glassfit-report-${Date.now()}.html`
  a.click()
}

// ─── E-Commerce API export ────────────────────────────────────────────────────
// Generates a JSON payload suitable for sending to any e-commerce backend
export function getEcommercePayload(userId) {
  const email = localStorage.getItem(PREFIX + 'current')
  if (!email) return null
  const user = read('user_' + email)
  if (!user) return null
  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    faceProfile: user.faceScan ? {
      shape:       user.faceScan.shape,
      ipd_px:      user.faceScan.ipd,
      faceWidth:   user.faceScan.fw,
      faceHeight:  user.faceScan.fh,
      jawRatio:    user.faceScan.jawRatio,
      browRatio:   user.faceScan.browRatio,
      scannedAt:   user.faceScan.scannedAt,
    } : null,
    wishlist:      user.wishlist || [],
    tryOnHistory:  (user.tryOnHistory || []).slice(0, 20),
    recommendations: user.recommendations || [],
    timestamp: new Date().toISOString(),
  }
}

// ─── Admin ────────────────────────────────────────────────────────────────────
export function deleteUser(email) {
  remove('user_' + email)
  write('email_list', getEmailList().filter(e => e !== email))
}

export function exportCSV() {
  const users = getAllUsers()
  const rows = [['Name','Email','Frame','Alignment Score','Face Shape','IPD(px)','Date']]
  users.forEach(u => {
    (u.tryOnHistory || []).forEach(h => {
      rows.push([
        u.name, u.email, h.glassName,
        h.alignmentScore != null ? h.alignmentScore + '%' : '—',
        u.faceScan?.shape || '—',
        u.faceScan?.ipd ? Math.round(u.faceScan.ipd) : '—',
        new Date(h.triedAt).toLocaleString(),
      ])
    })
  })
  return rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n')
}

export function getAdminStats() {
  const users = getAllUsers()
  const allTryOns = users.flatMap(u => (u.tryOnHistory || []).map(h => ({ ...h, userName: u.name, userEmail: u.email })))
  const frameCount = {}
  allTryOns.forEach(h => { frameCount[h.glassName] = (frameCount[h.glassName] || 0) + 1 })
  const faceShapes = {}
  users.forEach(u => { if (u.faceScan?.shape) faceShapes[u.faceScan.shape] = (faceShapes[u.faceScan.shape] || 0) + 1 })
  const avgScore = allTryOns.filter(h => h.alignmentScore != null).reduce((a, h, _, arr) => a + h.alignmentScore / arr.length, 0)
  return {
    totalUsers: users.length,
    totalTryOns: allTryOns.length,
    scannedFaces: users.filter(u => u.faceScan).length,
    avgAlignmentScore: Math.round(avgScore) || 0,
    topFrames: Object.entries(frameCount).sort((a,b) => b[1]-a[1]).slice(0,8).map(([name,count]) => ({ name, count })),
    faceShapes,
    recentActivity: allTryOns.sort((a,b) => new Date(b.triedAt)-new Date(a.triedAt)).slice(0,12),
    users,
  }
}

// ─── Custom frames (admin-added) ──────────────────────────────────────────────
export function getCustomFrames() {
  return read('custom_frames') || []
}
export function saveCustomFrame(frame) {
  const frames = getCustomFrames()
  const idx = frames.findIndex(f => f.id === frame.id)
  if (idx >= 0) frames[idx] = frame; else frames.push(frame)
  write('custom_frames', frames)
}
export function deleteCustomFrame(id) {
  write('custom_frames', getCustomFrames().filter(f => f.id !== id))
}

// ─── Theme ────────────────────────────────────────────────────────────────────
export function getTheme() { return localStorage.getItem(PREFIX + 'theme') || 'dark' }
export function setTheme(t) { localStorage.setItem(PREFIX + 'theme', t) }
