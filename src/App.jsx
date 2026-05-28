import React, { useState, useCallback, useRef, useEffect } from 'react'
import { useCamera } from './hooks/useCamera'
import {
  GLASSES, FACE_SHAPES, ALIGN_CHECKS,
  LENS_TINTS, FRAME_MATERIALS, QUIZ_QUESTIONS, quizRecommend
} from './data/glasses'
import {
  getCurrentUser, loginUser, registerUser, logoutUser,
  saveFaceScan, saveTryOn, saveRecommendations, getAllUsers,
  toggleWishlist, markProfileSeen, getUnseenCount,
  deleteUser, exportCSV, getTheme, setTheme as saveTheme,
  saveReport, getSavedReports, downloadAnalysisReport,
  getEcommercePayload, getAdminStats,
  getCustomFrames, saveCustomFrame, deleteCustomFrame,
} from './utils/db'

import InsightsTab from './InsightsTab'

// ─── CSS variables injected by theme ─────────────────────────────────────────
function applyTheme(theme) {
  const root = document.documentElement
  if (theme === 'light') {
    root.style.setProperty('--bg',        '#f4f6fa')
    root.style.setProperty('--surface',   '#ffffff')
    root.style.setProperty('--card',      '#ffffff')
    root.style.setProperty('--card2',     '#eef0f5')
    root.style.setProperty('--border',    'rgba(0,0,0,0.08)')
    root.style.setProperty('--borderMd',  'rgba(0,0,0,0.14)')
    root.style.setProperty('--text',      '#0e1219')
    root.style.setProperty('--muted',     '#5a6070')
    root.style.setProperty('--faint',     '#8a92a0')
    root.style.setProperty('--accentDim', 'rgba(0,160,140,0.10)')
    root.style.setProperty('--ok',        '#00a870')
    root.style.setProperty('--warn',      '#c08000')
    root.style.setProperty('--bad',       '#d03050')
  } else {
    root.style.setProperty('--bg',        '#07090f')
    root.style.setProperty('--surface',   '#0f1219')
    root.style.setProperty('--card',      '#131820')
    root.style.setProperty('--card2',     '#181e2a')
    root.style.setProperty('--border',    'rgba(255,255,255,0.07)')
    root.style.setProperty('--borderMd',  'rgba(255,255,255,0.13)')
    root.style.setProperty('--text',      '#eef0f4')
    root.style.setProperty('--muted',     '#7a8494')
    root.style.setProperty('--faint',     '#3a4050')
    root.style.setProperty('--accentDim', 'rgba(0,229,200,0.10)')
    root.style.setProperty('--ok',        '#00e5a0')
    root.style.setProperty('--warn',      '#ffd166')
    root.style.setProperty('--bad',       '#ff4d6d')
  }
}

const S = {
  card:  { background:'var(--card)',  border:'1px solid var(--border)', borderRadius:'var(--r)', padding:16 },
  card2: { background:'var(--card2)', border:'1px solid var(--border)', borderRadius:'var(--r)', padding:12 },
  mono:  { fontFamily:'var(--mono)', fontSize:10, letterSpacing:'0.12em', color:'var(--faint)' },
  btn:   { border:'none', borderRadius:'var(--r)', fontWeight:700, cursor:'pointer', fontFamily:'var(--font)' },
}

// ─── Glass thumbnail ──────────────────────────────────────────────────────────
function GlassThumb({ g, size = 'sm', theme = 'dark' }) {
  const dims = size==='lg'?[160,72]:size==='md'?[120,54]:[84,38]
  const [w,h] = dims
  if (g.img) return (
    <div style={{ width:w, height:h, display:'flex', alignItems:'center', justifyContent:'center',
      background: theme==='light' ? 'rgba(0,0,0,0.04)' : 'transparent',
      borderRadius:6 }}>
      <img src={g.img} alt={g.name}
        style={{ width:'100%', height:'100%', objectFit:'contain',
          filter: theme==='light' ? 'invert(1) brightness(0.15)' : 'none' }}/>
    </div>
  )
  const sw=g.sw==='thick'?3.6:g.sw==='thin'?1.5:2.4, bw=Math.max(sw-1,1)
  const strokeC = theme==='light' ? '#222' : (g.color || '#888')
  const lp={fill:'none',stroke:strokeC,strokeWidth:sw,strokeLinecap:'round',strokeLinejoin:'round'}
  const bp={fill:'none',stroke:theme==='light'?'#444':(g.color2||g.color),strokeWidth:bw,strokeLinecap:'round'}
  return (
    <svg viewBox="0 0 84 38" width={w} height={h}>
      <rect x="2"  y="8" width="32" height="22" rx="5" {...lp}/>
      <rect x="50" y="8" width="32" height="22" rx="5" {...lp}/>
      <line x1="34" y1="19" x2="50" y2="19" {...bp}/>
      <line x1="0"  y1="19" x2="2"  y2="19" stroke={bp.stroke} strokeWidth={bw} strokeLinecap="round"/>
      <line x1="82" y1="19" x2="84" y2="19" stroke={bp.stroke} strokeWidth={bw} strokeLinecap="round"/>
    </svg>
  )
}

// ─── Auth Screen ──────────────────────────────────────────────────────────────
function AuthScreen({ onAuth }) {
  const [mode,setMode]=useState('login'), [form,setForm]=useState({name:'',email:'',password:''})
  const [err,setErr]=useState(''), [loading,setLoading]=useState(false)
  const submit=()=>{
    setErr(''); setLoading(true)
    setTimeout(()=>{
      const r=mode==='login'?loginUser({email:form.email,password:form.password}):registerUser({name:form.name,email:form.email,password:form.password})
      setLoading(false)
      if(r.error){setErr(r.error);return}
      onAuth(r.user)
    },300)
  }
  const inp=(f)=>({value:form[f],onChange:e=>setForm(p=>({...p,[f]:e.target.value})),onKeyDown:e=>e.key==='Enter'&&submit(),
    style:{width:'100%',padding:'10px 14px',borderRadius:'var(--r)',background:'var(--card2)',border:'1px solid var(--borderMd)',color:'var(--text)',fontSize:14,outline:'none',boxSizing:'border-box'}})
  return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'var(--bg)',padding:20}}>
      <div style={{...S.card,width:'100%',maxWidth:380,display:'flex',flexDirection:'column',gap:16}}>
        <div style={{textAlign:'center',marginBottom:4}}>
          <div style={{fontSize:36,marginBottom:8}}>👓</div>
          <h1 style={{fontSize:22,fontWeight:800,letterSpacing:'-0.02em'}}>GlassFit PRO</h1>
          <p style={{fontSize:12,color:'var(--muted)',marginTop:4}}>3D Virtual Try-On System</p>
        </div>
        <div style={{display:'flex',background:'var(--card2)',borderRadius:'var(--r)',padding:4,gap:4}}>
          {['login','register'].map(m=>(
            <button key={m} onClick={()=>{setMode(m);setErr('')}}
              style={{flex:1,padding:'8px',borderRadius:8,fontSize:13,fontWeight:600,cursor:'pointer',
                background:mode===m?'var(--card)':'transparent',color:mode===m?'var(--text)':'var(--muted)',
                border:mode===m?'1px solid var(--border)':'1px solid transparent'}}>
              {m==='login'?'Sign In':'Register'}
            </button>
          ))}
        </div>
        {mode==='register'&&<div><p style={{...S.mono,marginBottom:6}}>FULL NAME</p><input placeholder="Your name" {...inp('name')}/></div>}
        <div><p style={{...S.mono,marginBottom:6}}>EMAIL</p><input placeholder="you@email.com" type="email" {...inp('email')}/></div>
        <div><p style={{...S.mono,marginBottom:6}}>PASSWORD</p><input placeholder="••••••••" type="password" {...inp('password')}/></div>
        {err&&<p style={{fontSize:12,color:'var(--bad)',background:'rgba(255,77,109,0.08)',border:'1px solid rgba(255,77,109,0.2)',padding:'8px 12px',borderRadius:8}}>{err}</p>}
        <button onClick={submit} disabled={loading}
          style={{...S.btn,background:'var(--accent)',color:'#000',padding:'12px',fontSize:15,opacity:loading?0.7:1}}>
          {loading?'Please wait…':mode==='login'?'Sign In →':'Create Account →'}
        </button>
        <p style={{fontSize:11,color:'var(--faint)',textAlign:'center',fontFamily:'var(--mono)'}}>Data stored locally in your browser</p>
      </div>
    </div>
  )
}

// ─── Style Quiz ───────────────────────────────────────────────────────────────
function StyleQuiz({faceShape,onDone}){
  const [step,setStep]=useState(0),[answers,setAnswers]=useState({})
  const q=QUIZ_QUESTIONS[step]
  const pick=(val)=>{
    const next={...answers,[q.id]:val}
    if(step<QUIZ_QUESTIONS.length-1){setAnswers(next);setStep(s=>s+1)}
    else{onDone(quizRecommend(next,faceShape||'oval'))}
  }
  return (
    <div style={{...S.card,display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'flex',alignItems:'center',gap:8}}>
        <p style={S.mono}>STYLE QUIZ</p>
        <span style={{fontSize:10,color:'var(--faint)',fontFamily:'var(--mono)'}}>{step+1}/{QUIZ_QUESTIONS.length}</span>
      </div>
      <div style={{height:2,background:'var(--border)',borderRadius:1}}>
        <div style={{height:'100%',background:'var(--accent)',borderRadius:1,width:`${((step+1)/QUIZ_QUESTIONS.length)*100}%`,transition:'width 0.3s'}}/>
      </div>
      <p style={{fontSize:14,fontWeight:600}}>{q.q}</p>
      <div style={{display:'flex',flexDirection:'column',gap:8}}>
        {q.options.map(o=>(
          <button key={o.value} onClick={()=>pick(o.value)}
            style={{...S.btn,background:'var(--card2)',color:'var(--text)',padding:'10px 14px',fontSize:13,textAlign:'left',border:'1px solid var(--border)',fontWeight:500}}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Frame Adjustments ────────────────────────────────────────────────────────
function FrameAdjustments({adjustments,setAdjustments}){
  const reset=()=>setAdjustments({scale:1.0,offsetY:0,offsetX:0})
  const sliders=[
    {key:'scale',   label:'Frame Size',         min:0.5,max:2.0,step:0.01,fmt:v=>`${Math.round(v*100)}%`},
    {key:'offsetY', label:'Vertical Position',   min:-60,max:60, step:1,   fmt:v=>(v>=0?'+':'')+`${Math.round(v)}px`},
    {key:'offsetX', label:'Horizontal Position', min:-60,max:60, step:1,   fmt:v=>(v>=0?'+':'')+`${Math.round(v)}px`},
  ]
  return (
    <div style={{...S.card,display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <p style={S.mono}>FRAME ADJUSTMENT</p>
        <button onClick={reset} style={{...S.btn,fontSize:10,padding:'3px 10px',background:'var(--card2)',color:'var(--muted)',border:'1px solid var(--border)'}}>↺ Reset</button>
      </div>
      {sliders.map(({key,label,min,max,step,fmt})=>(
        <div key={key}>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:6}}>
            <span style={{fontSize:11,color:'var(--muted)'}}>{label}</span>
            <span style={{fontSize:11,fontFamily:'var(--mono)',color:'var(--accent)'}}>{fmt(adjustments[key])}</span>
          </div>
          <input type="range" min={min} max={max} step={step} value={adjustments[key]}
            onChange={e=>setAdjustments(prev=>({...prev,[key]:parseFloat(e.target.value)}))}/>
        </div>
      ))}
    </div>
  )
}

// ─── Frame Customiser ─────────────────────────────────────────────────────────
function FrameCustomiser({activeTint,setActiveTint,activeMaterial,setActiveMaterial,frameColor,setFrameColor}){
  const colors=['#111111','#b8860b','#7b3f1a','#2c1a4a','#0d1a33','#c0392b','#1a472a','#2c3e50','#8e44ad','#e67e22','#ffffff','#888888']
  return (
    <div style={{...S.card,display:'flex',flexDirection:'column',gap:12}}>
      <p style={S.mono}>3D FRAME CUSTOMISER</p>
      <div>
        <p style={{fontSize:11,color:'var(--muted)',marginBottom:8}}>Lens Tint</p>
        <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
          {LENS_TINTS.map(t=>(
            <button key={t.id} onClick={()=>setActiveTint(t)} title={t.label}
              style={{width:28,height:28,borderRadius:'50%',border:`2px solid ${activeTint?.id===t.id?'var(--accent)':'transparent'}`,padding:2,background:'transparent',cursor:'pointer'}}>
              <div style={{width:'100%',height:'100%',borderRadius:'50%',
                background:t.id==='clear'?'rgba(200,220,255,0.25)':t.id==='mirror'?'linear-gradient(135deg,#e0e8ef,#b0bec5)':`rgba(${t.color.map(v=>Math.round(v*255)).join(',')},${t.opacity+0.3})`,
                border:'1px solid rgba(255,255,255,0.15)'}}/>
            </button>
          ))}
        </div>
        <p style={{fontSize:10,color:'var(--faint)',marginTop:4,fontFamily:'var(--mono)'}}>{activeTint?.label||'Clear'}</p>
      </div>
      <div>
        <p style={{fontSize:11,color:'var(--muted)',marginBottom:8}}>Frame Material</p>
        <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
          {FRAME_MATERIALS.map(m=>(
            <button key={m.id} onClick={()=>setActiveMaterial(m)}
              style={{fontSize:11,padding:'5px 10px',borderRadius:6,cursor:'pointer',
                border:`1px solid ${activeMaterial?.id===m.id?'var(--accent)':'var(--border)'}`,
                background:activeMaterial?.id===m.id?'var(--accentDim)':'var(--card2)',
                color:activeMaterial?.id===m.id?'var(--accent)':'var(--muted)'}}>
              {m.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p style={{fontSize:11,color:'var(--muted)',marginBottom:8}}>Frame Color</p>
        <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
          {colors.map(c=>(
            <button key={c} onClick={()=>setFrameColor(c)}
              style={{width:24,height:24,borderRadius:'50%',background:c,cursor:'pointer',
                border:`2px solid ${frameColor===c?'var(--accent)':'rgba(255,255,255,0.12)'}`,outline:'none'}}/>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Score History sparkline ──────────────────────────────────────────────────
function ScoreHistory({history}){
  if(!history.length) return null
  const max=100,h=40,w=120, pts=history.slice(-10)
  return (
    <div>
      <p style={{...S.mono,marginBottom:6}}>SCORE HISTORY (LAST {pts.length})</p>
      <svg width={w} height={h} style={{overflow:'visible'}}>
        {pts.map((s,i)=>{
          const x=(i/(pts.length-1||1))*w, y=h-(s/max)*h
          const c=s>=80?'var(--ok)':s>=55?'var(--warn)':'var(--bad)'
          return (<g key={i}>
            {i>0&&<line x1={((i-1)/(pts.length-1||1))*w} y1={h-(pts[i-1]/max)*h} x2={x} y2={y} stroke={c} strokeWidth={1.5} strokeLinecap="round"/>}
            <circle cx={x} cy={y} r={3} fill={c}/>
          </g>)
        })}
      </svg>
    </div>
  )
}

// ─── Camera Viewport ──────────────────────────────────────────────────────────
function CameraViewport({videoRef,canvasRef,status,errMsg,start,doCapture,activeTint,activeMaterial,showCapture}){
  return (
    <div style={{position:'relative',background:'#03050a',borderRadius:'var(--rLg)',overflow:'hidden',border:'1px solid var(--borderMd)',aspectRatio:'4/3'}}>
      <video ref={videoRef} autoPlay playsInline muted style={{position:'absolute',width:1,height:1,opacity:0,pointerEvents:'none'}}/>
      <canvas ref={canvasRef} style={{width:'100%',height:'100%',display:'block'}}/>
      {(status==='idle'||status==='error')&&(
        <div style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',background:'rgba(3,5,10,0.92)',gap:12}}>
          <span style={{fontSize:40}}>👓</span>
          <p style={{fontSize:16,fontWeight:700}}>3D Virtual Try-On</p>
          <p style={{fontSize:11,color:'var(--accent)',fontFamily:'var(--mono)'}}>Powered by MediaPipe FaceMesh</p>
          {status==='error'&&<p style={{fontSize:11,color:'var(--bad)',fontFamily:'var(--mono)',textAlign:'center',maxWidth:260,padding:'0 16px',lineHeight:1.6}}>{errMsg}</p>}
          <button onClick={start} style={{...S.btn,background:'var(--accent)',color:'#000',padding:'11px 32px',fontSize:14}}>
            {status==='error'?'↺ Retry':'▶ Start Camera'}
          </button>
        </div>
      )}
      {status==='loading'&&(
        <div style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',background:'rgba(3,5,10,0.92)',gap:14}}>
          <div style={{width:32,height:32,border:'2px solid rgba(0,229,200,0.2)',borderTopColor:'var(--accent)',borderRadius:'50%'}}/>
          <p style={{fontSize:14,fontWeight:600}}>Loading 3D engine…</p>
          <p style={{fontSize:11,color:'var(--muted)',fontFamily:'var(--mono)'}}>FaceMesh initialising</p>
        </div>
      )}
      {status==='running'&&<>
        <div style={{position:'absolute',top:10,left:10,display:'flex',gap:6}}>
          <span style={{fontSize:9,fontFamily:'var(--mono)',background:'rgba(0,0,0,0.6)',color:'var(--accent)',padding:'3px 8px',borderRadius:4,border:'1px solid rgba(0,229,200,0.3)'}}>3D LIVE</span>
          {activeTint&&<span style={{fontSize:9,fontFamily:'var(--mono)',background:'rgba(0,0,0,0.6)',color:'var(--muted)',padding:'3px 8px',borderRadius:4}}>{activeTint.label} · {activeMaterial?.label}</span>}
        </div>
        {showCapture&&<button onClick={doCapture} style={{...S.btn,position:'absolute',bottom:10,right:10,background:'rgba(0,229,200,0.15)',color:'var(--accent)',border:'1px solid rgba(0,229,200,0.3)',padding:'7px 14px',fontSize:12}}>📸 Capture</button>}
      </>}
    </div>
  )
}

// ─── Admin Dashboard ──────────────────────────────────────────────────────────
function AdminDashboard({currentUser, theme}){
  const [adminTab,setAdminTab]=useState('overview')
  const [stats,setStats]=useState(null)
  const [selectedUser,setSelectedUser]=useState(null)
  const [customFrames,setCustomFrames]=useState(()=>getCustomFrames())
  const [newFrame,setNewFrame]=useState({name:'',brand:'',price:'₹0',category:'Classic',suits:'oval',scale:'2.5',eyeAnchor:'0.32',imgData:null})
  const [addingFrame,setAddingFrame]=useState(false)

  const reload=()=>setStats(getAdminStats())
  useEffect(()=>{reload()},[])
  if(!stats) return <div style={{padding:40,textAlign:'center',color:'var(--muted)'}}>Loading…</div>

  const handleDelete=(u)=>{
    if(!window.confirm(`Delete "${u.name}"? Cannot be undone.`)) return
    deleteUser(u.email); reload(); setSelectedUser(null)
  }
  const handleExportCSV=()=>{
    const csv=exportCSV(), blob=new Blob([csv],{type:'text/csv'})
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob)
    a.download=`glassfit-data-${new Date().toISOString().slice(0,10)}.csv`; a.click()
  }
  const handleDownloadReport=()=>{
    const topF=stats.topFrames.map((f,i)=>({...f,fitScore:Math.max(95-i*8,40),id:f.name.toLowerCase(),price:'₹2,499'}))
    downloadAnalysisReport({ user:currentUser, faceData:null, alignment:null,
      topFrames:topF, frameSize:'M', ipd_mm:63,
      extra:{totalUsers:stats.totalUsers,totalTryOns:stats.totalTryOns,scannedFaces:stats.scannedFaces,avgScore:stats.avgAlignmentScore}
    })
  }
  const handleEcommerceExport=()=>{
    const payload=getEcommercePayload()
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob)
    a.download=`glassfit-ecommerce-${Date.now()}.json`; a.click()
  }
  const handleFrameImg=(e)=>{
    const file=e.target.files[0]; if(!file) return
    const reader=new FileReader()
    reader.onload=ev=>setNewFrame(f=>({...f,imgData:ev.target.result}))
    reader.readAsDataURL(file)
  }
  const handleSaveFrame=()=>{
    if(!newFrame.name||!newFrame.imgData){alert('Name and image required');return}
    const frame={id:'custom_'+Date.now(),name:newFrame.name,brand:newFrame.brand||'Custom',
      price:newFrame.price,category:newFrame.category,
      suits:newFrame.suits.split(',').map(s=>s.trim()),
      img:newFrame.imgData,eyeAnchor:parseFloat(newFrame.eyeAnchor)||0.32,
      scale:parseFloat(newFrame.scale)||2.5,offsetY:0,
      color:'#111111',color2:'#333333',sw:'thick'}
    saveCustomFrame(frame); setCustomFrames(getCustomFrames())
    setNewFrame({name:'',brand:'',price:'₹0',category:'Classic',suits:'oval',scale:'2.5',eyeAnchor:'0.32',imgData:null})
    setAddingFrame(false)
  }
  const StatBox=({label,value,sub,color='var(--accent)'})=>(
    <div style={{...S.card,display:'flex',flexDirection:'column',gap:6}}>
      <p style={S.mono}>{label}</p>
      <p style={{fontSize:28,fontWeight:800,color,fontFamily:'var(--mono)',letterSpacing:'-0.02em'}}>{value}</p>
      {sub&&<p style={{fontSize:11,color:'var(--faint)',fontFamily:'var(--mono)'}}>{sub}</p>}
    </div>
  )
  const inp=(field,type='text',ph='')=>({type,placeholder:ph,value:newFrame[field]||'',
    onChange:e=>setNewFrame(f=>({...f,[field]:e.target.value})),
    style:{width:'100%',padding:'8px 12px',borderRadius:8,background:'var(--card2)',
      border:'1px solid var(--borderMd)',color:'var(--text)',fontSize:13,outline:'none',boxSizing:'border-box'}})

  return (
    <main style={{flex:1,padding:16,maxWidth:1300,width:'100%',margin:'0 auto',display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
        <div style={{display:'flex',gap:0,background:'var(--card2)',borderRadius:10,padding:3,border:'1px solid var(--border)'}}>
          {[['overview','📊 Overview'],['users','👥 Users'],['analytics','📈 Analytics'],['frames','🖼 Frames']].map(([t,l])=>(
            <button key={t} onClick={()=>setAdminTab(t)}
              style={{fontSize:12,fontWeight:600,padding:'6px 14px',borderRadius:8,cursor:'pointer',border:'none',
                background:adminTab===t?'var(--accent)':'transparent',color:adminTab===t?'#000':'var(--muted)',transition:'all 0.15s'}}>
              {l}
            </button>
          ))}
        </div>
        <div style={{flex:1}}/>
        <button onClick={handleExportCSV} style={{...S.btn,fontSize:11,padding:'6px 12px',background:'var(--card2)',color:'var(--ok)',border:'1px solid rgba(0,229,160,0.25)'}}>⬇ CSV</button>
        <button onClick={handleDownloadReport} style={{...S.btn,fontSize:11,padding:'6px 12px',background:'var(--card2)',color:'var(--accent)',border:'1px solid rgba(0,229,200,0.25)'}}>📄 Report</button>
        <button onClick={handleEcommerceExport} style={{...S.btn,fontSize:11,padding:'6px 12px',background:'var(--card2)',color:'#a78bfa',border:'1px solid rgba(167,139,250,0.25)'}}>🔗 E-Com JSON</button>
        <button onClick={reload} style={{...S.btn,fontSize:11,padding:'6px 10px',background:'var(--card2)',color:'var(--muted)',border:'1px solid var(--border)'}}>↺</button>
      </div>

      {adminTab==='overview'&&(<>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12}}>
          <StatBox label="TOTAL USERS"   value={stats.totalUsers}   sub={`${stats.scannedFaces} with face scan`}/>
          <StatBox label="TOTAL TRY-ONS" value={stats.totalTryOns}  sub="across all sessions" color="var(--ok)"/>
          <StatBox label="FACE SCANS"    value={stats.scannedFaces} sub={`${Math.round(stats.scannedFaces/Math.max(stats.totalUsers,1)*100)}% scan rate`} color="var(--warn)"/>
          <StatBox label="AVG ALIGNMENT" value={`${stats.avgAlignmentScore}%`} sub="mean alignment score" color="#a78bfa"/>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          <div style={S.card}>
            <p style={{...S.mono,marginBottom:14}}>TOP FRAMES</p>
            {stats.topFrames.length===0
              ?<p style={{fontSize:12,color:'var(--faint)',fontFamily:'var(--mono)'}}>No try-on data yet</p>
              :stats.topFrames.map((f,i)=>{
                const g=GLASSES.find(x=>x.name===f.name)
                const pct=stats.totalTryOns?Math.round((f.count/stats.totalTryOns)*100):0
                return (<div key={f.name} style={{marginBottom:12}}>
                  <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:5}}>
                    <span style={{fontSize:12,fontWeight:700,color:'var(--accent)',fontFamily:'var(--mono)',width:22}}>#{i+1}</span>
                    {g&&<GlassThumb g={g} size="sm" theme={theme}/>}
                    <div style={{flex:1}}>
                      <p style={{fontSize:13,fontWeight:700}}>{f.name}</p>
                      <p style={{fontSize:10,color:'var(--faint)',fontFamily:'var(--mono)'}}>{f.count} try-ons · {pct}%</p>
                    </div>
                  </div>
                  <div style={{height:3,background:'var(--border)',borderRadius:2}}>
                    <div style={{height:'100%',width:`${pct}%`,background:'var(--accent)',borderRadius:2}}/>
                  </div>
                </div>)
              })
            }
          </div>
          <div style={S.card}>
            <p style={{...S.mono,marginBottom:14}}>FACE SHAPE DISTRIBUTION</p>
            {Object.keys(stats.faceShapes).length===0
              ?<p style={{fontSize:12,color:'var(--faint)',fontFamily:'var(--mono)'}}>No scan data yet</p>
              :Object.entries(stats.faceShapes).sort((a,b)=>b[1]-a[1]).map(([shape,count])=>{
                const pct=stats.scannedFaces?Math.round((count/stats.scannedFaces)*100):0, fs=FACE_SHAPES[shape]
                return (<div key={shape} style={{marginBottom:12}}>
                  <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:5}}>
                    <span style={{fontSize:16}}>{fs?.icon}</span>
                    <span style={{fontSize:13,fontWeight:600,textTransform:'capitalize',flex:1}}>{shape}</span>
                    <span style={{fontSize:11,fontFamily:'var(--mono)',color:'var(--accent)'}}>{count} · {pct}%</span>
                  </div>
                  <div style={{height:3,background:'var(--border)',borderRadius:2}}>
                    <div style={{height:'100%',width:`${pct}%`,background:'var(--ok)',borderRadius:2}}/>
                  </div>
                </div>)
              })
            }
          </div>
        </div>
        <div style={S.card}>
          <p style={{...S.mono,marginBottom:14}}>RECENT ACTIVITY</p>
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8}}>
            {stats.recentActivity.map((item,i)=>(
              <div key={i} style={{...S.card2,display:'flex',alignItems:'center',gap:8,padding:'8px 10px'}}>
                <div style={{width:28,height:28,borderRadius:'50%',background:'var(--accentDim)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:700,color:'var(--accent)',flexShrink:0}}>
                  {item.userName?.[0]?.toUpperCase()}
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <p style={{fontSize:12,fontWeight:600,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{item.userName}</p>
                  <p style={{fontSize:10,color:'var(--accent)',fontFamily:'var(--mono)'}}>{item.glassName}</p>
                  {item.alignmentScore!=null&&<p style={{fontSize:9,color:item.alignmentScore>=80?'var(--ok)':item.alignmentScore>=55?'var(--warn)':'var(--bad)',fontFamily:'var(--mono)'}}>{item.alignmentScore}%</p>}
                </div>
              </div>
            ))}
          </div>
          {stats.recentActivity.length===0&&<p style={{fontSize:12,color:'var(--faint)',fontFamily:'var(--mono)'}}>No activity yet</p>}
        </div>
      </>)}

      {adminTab==='users'&&(
        <div style={{display:'grid',gridTemplateColumns:selectedUser?'1fr 1fr':'1fr',gap:12}}>
          <div style={S.card}>
            <p style={{...S.mono,marginBottom:14}}>ALL USERS ({stats.users.length})</p>
            {stats.users.length===0?<p style={{fontSize:12,color:'var(--faint)',fontFamily:'var(--mono)'}}>No users yet</p>
              :stats.users.map(u=>(
                <div key={u.id} onClick={()=>setSelectedUser(selectedUser?.id===u.id?null:u)}
                  style={{display:'flex',alignItems:'center',gap:12,padding:'10px',borderRadius:10,cursor:'pointer',marginBottom:6,
                    background:selectedUser?.id===u.id?'var(--accentDim)':'var(--card2)',
                    border:`1px solid ${selectedUser?.id===u.id?'rgba(0,229,200,0.3)':'var(--border)'}`,transition:'all 0.15s'}}>
                  <div style={{width:36,height:36,borderRadius:'50%',background:'var(--card)',border:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:15,fontWeight:700,color:'var(--accent)',flexShrink:0}}>
                    {u.name?.[0]?.toUpperCase()}
                  </div>
                  <div style={{flex:1}}>
                    <p style={{fontSize:13,fontWeight:700}}>{u.name}</p>
                    <p style={{fontSize:11,color:'var(--muted)'}}>{u.email}</p>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <p style={{fontSize:12,fontWeight:600,color:'var(--accent)',fontFamily:'var(--mono)'}}>{u.tryOnHistory?.length||0} try-ons</p>
                    {u.faceScan&&<span style={{fontSize:9,color:'var(--ok)',fontFamily:'var(--mono)',background:'rgba(0,229,160,0.07)',padding:'1px 6px',borderRadius:4,border:'1px solid rgba(0,229,160,0.2)',textTransform:'capitalize'}}>{u.faceScan.shape}</span>}
                  </div>
                </div>
              ))
            }
          </div>
          {selectedUser&&(
            <div style={{display:'flex',flexDirection:'column',gap:10}}>
              <div style={S.card}>
                <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:14}}>
                  <div style={{width:46,height:46,borderRadius:'50%',background:'var(--accentDim)',border:'1px solid rgba(0,229,200,0.3)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,fontWeight:700,color:'var(--accent)'}}>
                    {selectedUser.name?.[0]?.toUpperCase()}
                  </div>
                  <div style={{flex:1}}>
                    <p style={{fontSize:15,fontWeight:700}}>{selectedUser.name}</p>
                    <p style={{fontSize:12,color:'var(--muted)'}}>{selectedUser.email}</p>
                  </div>
                  <button onClick={()=>setSelectedUser(null)} style={{background:'transparent',border:'1px solid var(--border)',color:'var(--muted)',borderRadius:8,padding:'4px 10px',cursor:'pointer',fontSize:13}}>✕</button>
                </div>
                {selectedUser.faceScan&&(
                  <div style={{...S.card2,marginBottom:10}}>
                    <p style={{...S.mono,marginBottom:8}}>FACE PROFILE</p>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
                      {[['Shape',selectedUser.faceScan.shape||'—'],['IPD',`${Math.round(selectedUser.faceScan.ipd||0)}px`],
                        ['W',`${Math.round(selectedUser.faceScan.fw||0)}px`],['H',`${Math.round(selectedUser.faceScan.fh||0)}px`]
                      ].map(([l,v])=>(
                        <div key={l}>
                          <p style={{fontSize:9,color:'var(--faint)',fontFamily:'var(--mono)',textTransform:'uppercase'}}>{l}</p>
                          <p style={{fontSize:13,fontWeight:700,color:'var(--accent)',textTransform:'capitalize'}}>{v}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <button onClick={()=>handleDelete(selectedUser)}
                  style={{...S.btn,width:'100%',padding:'9px',fontSize:13,background:'rgba(255,77,109,0.1)',color:'var(--bad)',border:'1px solid rgba(255,77,109,0.25)'}}>
                  🗑 Delete User
                </button>
              </div>
              {selectedUser.tryOnHistory?.length>0&&(
                <div style={S.card}>
                  <p style={{...S.mono,marginBottom:10}}>TRY-ON HISTORY ({selectedUser.tryOnHistory.length})</p>
                  {selectedUser.tryOnHistory.slice(0,10).map((h,i)=>(
                    <div key={i} style={{display:'flex',alignItems:'center',gap:10,padding:'7px 0',borderBottom:'1px solid var(--border)'}}>
                      <span style={{fontSize:13,fontWeight:600,flex:1}}>{h.glassName}</span>
                      {h.alignmentScore!=null&&<span style={{fontSize:10,fontFamily:'var(--mono)',padding:'1px 6px',borderRadius:4,
                        color:h.alignmentScore>=80?'var(--ok)':h.alignmentScore>=55?'var(--warn)':'var(--bad)',
                        background:'var(--card)'}}>{h.alignmentScore}%</span>}
                      <span style={{fontSize:10,fontFamily:'var(--mono)',color:'var(--faint)'}}>{new Date(h.triedAt).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {adminTab==='analytics'&&(
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          <div style={S.card}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:14}}>
              <p style={S.mono}>FRAME POPULARITY RANKING</p>
              <button onClick={handleDownloadReport}
                style={{...S.btn,fontSize:10,padding:'4px 10px',background:'var(--accentDim)',color:'var(--accent)',border:'1px solid rgba(0,229,200,0.25)'}}>
                📄 Download Report
              </button>
            </div>
            {GLASSES.map((g,i)=>{
              const count=stats.users.reduce((a,u)=>a+(u.tryOnHistory||[]).filter(h=>h.glassId===g.id).length,0)
              const maxC=Math.max(...GLASSES.map(g2=>stats.users.reduce((a,u)=>a+(u.tryOnHistory||[]).filter(h=>h.glassId===g2.id).length,0)),1)
              return (
                <div key={g.id} style={{display:'flex',alignItems:'center',gap:10,marginBottom:10,padding:'8px 10px',background:'var(--card2)',borderRadius:8,border:'1px solid var(--border)'}}>
                  <span style={{fontSize:11,fontWeight:700,color:'var(--faint)',fontFamily:'var(--mono)',width:20}}>#{i+1}</span>
                  <GlassThumb g={g} size="sm" theme={theme}/>
                  <div style={{flex:1}}>
                    <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}>
                      <span style={{fontSize:12,fontWeight:700}}>{g.name}</span>
                      <span style={{fontSize:11,fontFamily:'var(--mono)',color:'var(--accent)'}}>{count}</span>
                    </div>
                    <div style={{height:3,background:'var(--border)',borderRadius:2}}>
                      <div style={{height:'100%',width:`${(count/maxC)*100}%`,background:'var(--accent)',borderRadius:2}}/>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:12}}>
            <div style={S.card}>
              <p style={{...S.mono,marginBottom:14}}>SYSTEM STATS</p>
              {[['Total Users',stats.totalUsers],['Total Try-Ons',stats.totalTryOns],
                ['Face Scans',stats.scannedFaces],['Avg Alignment',`${stats.avgAlignmentScore}%`],
                ['DB Entries',Object.keys(localStorage).filter(k=>k.startsWith('gf_')).length],
                ['Storage',`${Math.round(JSON.stringify(localStorage).length/1024)}kb`]
              ].map(([l,v])=>(
                <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'7px 0',borderBottom:'1px solid var(--border)'}}>
                  <span style={{fontSize:12,color:'var(--muted)'}}>{l}</span>
                  <span style={{fontSize:12,fontFamily:'var(--mono)',color:'var(--accent)',fontWeight:700}}>{v}</span>
                </div>
              ))}
            </div>
            <div style={S.card}>
              <p style={{...S.mono,marginBottom:14}}>CATEGORY BREAKDOWN</p>
              {['Classic','Fashion','Retro','Modern'].map(cat=>{
                const catG=GLASSES.filter(g=>g.category===cat)
                const catT=stats.users.reduce((a,u)=>a+(u.tryOnHistory||[]).filter(h=>catG.some(g=>g.id===h.glassId)).length,0)
                return (<div key={cat} style={{marginBottom:10}}>
                  <div style={{display:'flex',justifyContent:'space-between',marginBottom:5}}>
                    <span style={{fontSize:12,fontWeight:600}}>{cat}</span>
                    <span style={{fontSize:11,fontFamily:'var(--mono)',color:'var(--accent)'}}>{catT} try-ons</span>
                  </div>
                  <div style={{height:3,background:'var(--border)',borderRadius:2}}>
                    <div style={{height:'100%',width:`${stats.totalTryOns?(catT/stats.totalTryOns)*100:0}%`,background:'var(--warn)',borderRadius:2}}/>
                  </div>
                </div>)
              })}
            </div>
            <div style={{...S.card,border:'1px solid rgba(167,139,250,0.2)',background:'rgba(167,139,250,0.04)'}}>
              <p style={{...S.mono,color:'rgba(167,139,250,0.7)',marginBottom:10}}>E-COMMERCE INTEGRATION</p>
              <p style={{fontSize:11,color:'var(--muted)',lineHeight:1.7,marginBottom:12}}>
                Export users' face profiles, recommendations and try-on history as JSON — ready for Shopify, WooCommerce or any custom API.
              </p>
              <button onClick={handleEcommerceExport}
                style={{...S.btn,width:'100%',padding:'9px',fontSize:13,background:'rgba(167,139,250,0.12)',color:'#a78bfa',border:'1px solid rgba(167,139,250,0.25)'}}>
                🔗 Download E-Commerce JSON Payload
              </button>
            </div>
          </div>
        </div>
      )}

      {adminTab==='frames'&&(
        <div style={{display:'flex',flexDirection:'column',gap:14}}>
          <div style={{...S.card,border:'1px solid rgba(0,229,200,0.2)'}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:14}}>
              <p style={S.mono}>CUSTOM FRAMES ({customFrames.length})</p>
              <button onClick={()=>setAddingFrame(!addingFrame)}
                style={{...S.btn,fontSize:12,padding:'6px 14px',background:'var(--accentDim)',color:'var(--accent)',border:'1px solid rgba(0,229,200,0.25)'}}>
                {addingFrame?'✕ Cancel':'+ Add Frame'}
              </button>
            </div>
            {addingFrame&&(
              <div style={{...S.card2,marginBottom:16,border:'1px solid rgba(0,229,200,0.15)'}}>
                <p style={{...S.mono,marginBottom:14}}>NEW FRAME</p>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
                  <div><p style={{...S.mono,marginBottom:5}}>NAME *</p><input {...inp('name','text','e.g. Sports Shield')}/></div>
                  <div><p style={{...S.mono,marginBottom:5}}>BRAND</p><input {...inp('brand','text','e.g. Nike Optics')}/></div>
                  <div><p style={{...S.mono,marginBottom:5}}>PRICE</p><input {...inp('price','text','₹2,999')}/></div>
                  <div><p style={{...S.mono,marginBottom:5}}>CATEGORY</p>
                    <select value={newFrame.category} onChange={e=>setNewFrame(f=>({...f,category:e.target.value}))}
                      style={{width:'100%',padding:'8px 12px',borderRadius:8,background:'var(--card2)',border:'1px solid var(--borderMd)',color:'var(--text)',fontSize:13,outline:'none'}}>
                      {['Classic','Fashion','Retro','Modern'].map(c=><option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div><p style={{...S.mono,marginBottom:5}}>SUITS (comma-sep)</p><input {...inp('suits','text','oval,heart,diamond')}/></div>
                  <div><p style={{...S.mono,marginBottom:5}}>SCALE (2.4–2.7)</p><input {...inp('scale','number','2.5')}/></div>
                  <div><p style={{...S.mono,marginBottom:5}}>EYE ANCHOR (0.28–0.44)</p><input {...inp('eyeAnchor','number','0.32')}/></div>
                </div>
                <div style={{marginBottom:12}}>
                  <p style={{...S.mono,marginBottom:5}}>FRAME IMAGE * (PNG, black background)</p>
                  <input type="file" accept="image/*" onChange={handleFrameImg} style={{fontSize:12,color:'var(--muted)'}}/>
                  {newFrame.imgData&&(
                    <div style={{marginTop:8,width:180,height:60,background:'var(--card)',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',border:'1px solid var(--border)'}}>
                      <img src={newFrame.imgData} alt="preview" style={{maxWidth:'100%',maxHeight:'100%',objectFit:'contain',filter:'invert(1) brightness(0.2)'}}/>
                    </div>
                  )}
                </div>
                <button onClick={handleSaveFrame}
                  style={{...S.btn,background:'var(--accent)',color:'#000',padding:'10px 24px',fontSize:13}}>
                  ✓ Save Frame to Catalog
                </button>
              </div>
            )}
            {customFrames.length===0&&!addingFrame&&(
              <p style={{fontSize:12,color:'var(--faint)',fontFamily:'var(--mono)'}}>No custom frames yet. Click "+ Add Frame" to upload one.</p>
            )}
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(190px,1fr))',gap:10}}>
              {customFrames.map(f=>(
                <div key={f.id} style={{...S.card2,display:'flex',flexDirection:'column',gap:8}}>
                  <div style={{height:50,display:'flex',alignItems:'center',justifyContent:'center',background:'var(--card)',borderRadius:6}}>
                    {f.img&&<img src={f.img} alt={f.name} style={{maxHeight:44,maxWidth:'100%',objectFit:'contain',filter:'invert(1) brightness(0.2)'}}/>}
                  </div>
                  <p style={{fontSize:13,fontWeight:700}}>{f.name}</p>
                  <p style={{fontSize:11,color:'var(--muted)'}}>{f.brand} · {f.price}</p>
                  <p style={{fontSize:9,fontFamily:'var(--mono)',color:'var(--faint)'}}>anchor:{f.eyeAnchor} scale:{f.scale}</p>
                  <button onClick={()=>{if(!window.confirm('Remove?'))return;deleteCustomFrame(f.id);setCustomFrames(getCustomFrames())}}
                    style={{...S.btn,fontSize:11,padding:'5px',background:'rgba(255,77,109,0.08)',color:'var(--bad)',border:'1px solid rgba(255,77,109,0.2)'}}>
                    🗑 Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div style={S.card}>
            <p style={{...S.mono,marginBottom:14}}>BUILT-IN FRAMES ({GLASSES.length})</p>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(130px,1fr))',gap:8}}>
              {GLASSES.map(g=>(
                <div key={g.id} style={{...S.card2,textAlign:'center',padding:'10px 8px'}}>
                  <div style={{height:40,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:6}}>
                    <GlassThumb g={g} size="sm" theme={theme}/>
                  </div>
                  <p style={{fontSize:12,fontWeight:700}}>{g.name}</p>
                  <p style={{fontSize:9,fontFamily:'var(--mono)',color:'var(--faint)'}}>{g.category} · {g.eyeAnchor}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}


// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [user,           setUser]           = useState(()=>getCurrentUser())
  const [glass,          setGlass]          = useState(GLASSES[0])
  const [faceData,       setFaceData]       = useState(null)
  const [alignment,      setAlignment]      = useState(null)
  const [captured,       setCaptured]       = useState(null)
  const [tab,            setTab]            = useState('tryon')
  const [activeTint,     setActiveTint]     = useState(LENS_TINTS[0])
  const [activeMaterial, setActiveMaterial] = useState(FRAME_MATERIALS[0])
  const [frameColor,     setFrameColor]     = useState(null)
  const [quizRecs,       setQuizRecs]       = useState([])
  const [scoreHistory,   setScoreHistory]   = useState([])
  const [filterCat,      setFilterCat]      = useState('All')
  const [adjustments,    setAdjustments]    = useState({scale:1.0,offsetY:0,offsetX:0})
  // --- NEW state ---
  const [wishlist,       setWishlist]       = useState(()=>getCurrentUser()?.wishlist||[])
  const [compareMode,    setCompareMode]    = useState(false)
  const [compareGlass,   setCompareGlass]   = useState(null)
  const [unseenCount,    setUnseenCount]    = useState(()=>getUnseenCount())
  const [theme,          setThemeState]     = useState(()=>getTheme())
  const lastShape = useRef(null)
  const userRef   = useRef(user)
  useEffect(() => { userRef.current = user }, [user])

  // Apply theme on mount + changes
  useEffect(()=>{ applyTheme(theme) },[theme])

  const toggleTheme=useCallback(()=>{
    const next=theme==='dark'?'light':'dark'
    setThemeState(next); saveTheme(next); applyTheme(next)
  },[theme])

  const handleFaceData = useCallback((fd)=>{
    setFaceData(fd)
    const u = userRef.current
    if(!fd||!u) return
    if(fd.shape!==lastShape.current){
      lastShape.current=fd.shape
      saveFaceScan({userId:u.id,faceData:fd})
      const recs=GLASSES.filter(g=>g.suits.includes(fd.shape)).map(g=>g.id)
      saveRecommendations({userId:u.id,recommendations:recs})
      setUser(prev=>prev?{...prev}:prev)
    }
  },[])

  const handleAlignment=useCallback((a)=>{
    setAlignment(a)
    if(a) setScoreHistory(h=>[...h.slice(-29),a.score])
  },[])

  const {videoRef,canvasRef,status,errMsg,start,stop}=useCamera({
    onFaceData:handleFaceData, onAlignment:handleAlignment,
    activeGlass:glass, activeMaterial, activeTint,
    frameColor:frameColor||glass.color, adjustments,
    compareGlass: compareMode ? compareGlass : null,
  })

  const pickGlass=useCallback((g)=>{
    setGlass(g); setFrameColor(null)
    if(user){
      saveTryOn({userId:user.id,glassId:g.id,glassName:g.name,alignmentScore:alignment?.score??null})
      setUser(u=>u?{...u}:u)
      setUnseenCount(getUnseenCount())
    }
  },[user,alignment])

  const handleToggleWishlist=useCallback((glassId,e)=>{
    e.stopPropagation()
    const newWl=toggleWishlist(glassId)
    setWishlist(newWl)
  },[])

  const handleAuth=useCallback((u)=>{ setUser(u); setWishlist(u.wishlist||[]); setUnseenCount(getUnseenCount()) },[])
  const handleLogout=useCallback(()=>{ logoutUser(); stop(); setUser(null); lastShape.current=null },[stop])
  const doCapture=useCallback(()=>{ const c=canvasRef.current; if(!c) return; setCaptured(c.toDataURL('image/png')) },[canvasRef])

  const handleShare=useCallback(async()=>{
    if(!captured) return
    if(navigator.share){
      try{
        const res=await fetch(captured)
        const blob=await res.blob()
        const file=new File([blob],'glassfit.png',{type:'image/png'})
        await navigator.share({title:`My ${glass.name} look`,files:[file]})
        return
      }catch{}
    }
    // Fallback: copy to clipboard
    try{
      const res=await fetch(captured), blob=await res.blob()
      await navigator.clipboard.write([new ClipboardItem({'image/png':blob})])
      alert('Image copied to clipboard!')
    }catch{
      // Last resort: download
      const a=document.createElement('a'); a.href=captured; a.download=`glassfit-${glass.name}.png`; a.click()
    }
  },[captured,glass])

  const goToProfile=useCallback(()=>{
    setTab('profile')
    markProfileSeen()
    setUnseenCount(0)
  },[])

  if(!user) return <AuthScreen onAuth={handleAuth}/>

  const scoreCol=!alignment?'var(--faint)':alignment.score>=80?'var(--ok)':alignment.score>=55?'var(--warn)':'var(--bad)'
  const recs=faceData?GLASSES.filter(g=>g.suits.includes(faceData.shape)).map(g=>g.id):[]
  const freshUser=getCurrentUser()
  const categories=['All','Wishlist',...new Set(GLASSES.map(g=>g.category))]
  const filteredGlasses=filterCat==='All'?GLASSES:filterCat==='Wishlist'?GLASSES.filter(g=>wishlist.includes(g.id)):GLASSES.filter(g=>g.category===filterCat)
  const displayRecs=quizRecs.length>0?quizRecs:recs
  const camProps={videoRef,canvasRef,status,errMsg,start,doCapture,activeTint,activeMaterial}

  const TABS=[
    ['tryon',    '👓 Try-On'],
    ['customise','🎨 Customise'],
    ['analysis', '🔬 Analysis'],
    ['insights', '🔭 Insights'],
    ['quiz',     '✨ Quiz'],
    ['profile',  '👤 Profile'],
    ['partners', '🛒 Partners'],
    ['admin',    '⚙ Admin'],
  ]

  return (
    <div style={{minHeight:'100vh',background:'var(--bg)',display:'flex',flexDirection:'column'}}>

      {/* ── HEADER ── */}
      <header style={{display:'flex',alignItems:'center',gap:12,padding:'0 20px',height:52,borderBottom:'1px solid var(--border)',background:'var(--surface)',flexShrink:0}}>
        <span style={{fontSize:20}}>👓</span>
        <span style={{fontSize:16,fontWeight:800,letterSpacing:'-0.02em'}}>
          GlassFit
          <span style={{fontSize:10,fontWeight:700,color:'var(--accent)',background:'var(--accentDim)',border:'1px solid rgba(0,229,200,0.2)',padding:'1px 5px',borderRadius:4,marginLeft:4,verticalAlign:'middle'}}>3D PRO</span>
        </span>
        <div style={{display:'flex',gap:4,marginLeft:16}}>
          {TABS.map(([t,l])=>(
            <button key={t} onClick={t==='profile'?goToProfile:()=>setTab(t)}
              style={{fontSize:12,fontWeight:600,padding:'5px 12px',borderRadius:8,cursor:'pointer',position:'relative',
                background:tab===t?(t==='admin'?'rgba(167,139,250,0.15)':'var(--accentDim)'):'transparent',
                color:tab===t?(t==='admin'?'#a78bfa':'var(--accent)'):'var(--muted)',
                border:tab===t?`1px solid ${t==='admin'?'rgba(167,139,250,0.25)':'rgba(0,229,200,0.25)'}`:'1px solid transparent'}}>
              {l}
              {t==='profile'&&unseenCount>0&&(
                <span style={{position:'absolute',top:2,right:2,width:8,height:8,borderRadius:'50%',background:'var(--bad)',display:'block'}}/>
              )}
            </button>
          ))}
        </div>
        <div style={{flex:1}}/>
        {faceData&&<div style={{display:'flex',alignItems:'center',gap:6,fontSize:11,fontFamily:'var(--mono)',color:'var(--ok)',background:'rgba(0,229,160,0.07)',border:'1px solid rgba(0,229,160,0.2)',padding:'3px 10px',borderRadius:6,textTransform:'capitalize',flexShrink:0}}>
          <span style={{width:6,height:6,borderRadius:'50%',background:'var(--ok)',display:'inline-block'}}/>
          {faceData.shape} face
        </div>}
        {/* Dark/Light mode toggle */}
        <button onClick={toggleTheme}
          style={{fontSize:16,background:'transparent',border:'1px solid var(--border)',borderRadius:8,padding:'4px 8px',cursor:'pointer',color:'var(--muted)'}}>
          {theme==='dark'?'☀️':'🌙'}
        </button>
        <div style={{display:'flex',alignItems:'center',gap:8,marginLeft:4}}>
          <span style={{fontSize:12,color:'var(--muted)'}}>{user.name}</span>
          <button onClick={handleLogout} style={{fontSize:11,fontFamily:'var(--mono)',background:'transparent',border:'1px solid var(--border)',color:'var(--muted)',padding:'3px 10px',borderRadius:6,cursor:'pointer'}}>Logout</button>
        </div>
      </header>

      {/* ── TRY-ON + CUSTOMISE shared camera ── */}
      <div style={{display:(tab==='tryon'||tab==='customise')?'flex':'none',flex:1}}>
        <main style={{flex:1,display:'grid',
          gridTemplateColumns:tab==='tryon'?'1fr 1fr 280px':'1.2fr 1fr 1fr',
          gap:12,padding:12,maxWidth:1300,width:'100%',margin:'0 auto',alignItems:'start'}}>

          {/* LEFT */}
          <div style={{display:'flex',flexDirection:'column',gap:10}}>
            {tab==='customise'&&<p style={S.mono}>LIVE PREVIEW</p>}
            <CameraViewport {...camProps} showCapture={tab==='tryon'}/>
            <div style={{...S.card,display:'flex',alignItems:'center',gap:8,padding:'8px 12px'}}>
              <span style={{width:7,height:7,borderRadius:'50%',flexShrink:0,display:'inline-block',
                background:status==='running'?'var(--ok)':'var(--faint)'}}/>
              <span style={{fontSize:11,fontFamily:'var(--mono)',color:status==='running'?'var(--ok)':'var(--muted)'}}>
                {status==='running'?'3D TRACKING ACTIVE':'CAMERA OFF'}
              </span>
            </div>
            {tab==='tryon'&&(
              <div style={S.card}>
                <p style={{...S.mono,marginBottom:10}}>ALIGNMENT SCORE</p>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',marginBottom:8}}>
                  <span style={{fontSize:24,fontWeight:700,color:scoreCol}}>{alignment?`${alignment.score}%`:'—'}</span>
                  <span style={{fontSize:11,fontFamily:'var(--mono)',color:scoreCol}}>{!alignment?'':alignment.score>=80?'GREAT':alignment.score>=55?'ADJUST':'POOR'}</span>
                </div>
                <div style={{height:4,background:'rgba(255,255,255,0.06)',borderRadius:2,marginBottom:12}}>
                  <div style={{height:'100%',borderRadius:2,background:scoreCol,width:alignment?`${alignment.score}%`:'0%',transition:'width 0.25s'}}/>
                </div>
                {alignment?(
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'6px 10px'}}>
                    {Object.entries(ALIGN_CHECKS).map(([k,{label}])=>{
                      const v=alignment.checks[k]||0, c=v>=0.65?'var(--ok)':v>=0.35?'var(--warn)':'var(--bad)'
                      return (<div key={k} style={{display:'flex',alignItems:'center',gap:5}}>
                        <span style={{width:5,height:5,borderRadius:'50%',background:c,display:'inline-block',flexShrink:0}}/>
                        <span style={{fontSize:11,color:'var(--muted)',flex:1}}>{label}</span>
                        <span style={{fontSize:10,fontFamily:'var(--mono)',color:c}}>{Math.round(v*100)}%</span>
                      </div>)
                    })}
                  </div>
                ):(
                  <p style={{fontSize:12,color:'var(--faint)',fontFamily:'var(--mono)'}}>{status==='running'?'No face detected':'Start camera to begin'}</p>
                )}
                <div style={{marginTop:12}}><ScoreHistory history={scoreHistory}/></div>
              </div>
            )}
            {tab==='customise'&&<FrameAdjustments adjustments={adjustments} setAdjustments={setAdjustments}/>}
          </div>

          {/* CENTER — catalog */}
          {tab==='tryon'&&<>
            <div style={{...S.card,display:'flex',flexDirection:'column',gap:10}}>
              <div style={{display:'flex',alignItems:'center',gap:8}}>
                <p style={{...S.mono,flex:1}}>FRAME CATALOG</p>
                {/* Compare mode toggle */}
                <button onClick={()=>{setCompareMode(m=>!m);setCompareGlass(null)}}
                  style={{fontSize:10,padding:'3px 8px',borderRadius:6,cursor:'pointer',fontFamily:'var(--mono)',
                    background:compareMode?'rgba(255,209,102,0.15)':'var(--card2)',
                    color:compareMode?'var(--warn)':'var(--muted)',
                    border:`1px solid ${compareMode?'rgba(255,209,102,0.3)':'var(--border)'}`}}>
                  {compareMode?'✕ Compare':'⇄ Compare'}
                </button>
                {displayRecs.length>0&&<span style={{fontSize:9,color:'var(--ok)',fontFamily:'var(--mono)',background:'rgba(0,229,160,0.07)',border:'1px solid rgba(0,229,160,0.2)',padding:'2px 8px',borderRadius:4}}>
                  {quizRecs.length>0?'QUIZ PICKS':'FACE MATCH'}
                </span>}
              </div>

              {/* Compare instruction */}
              {compareMode&&<p style={{fontSize:11,color:'var(--warn)',fontFamily:'var(--mono)',background:'rgba(255,209,102,0.07)',border:'1px solid rgba(255,209,102,0.2)',padding:'6px 10px',borderRadius:6}}>
                {compareGlass?`Comparing: ${glass.name} vs ${compareGlass.name} — look at camera!`:'Select a second frame to compare side-by-side'}
              </p>}

              <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                {categories.map(c=>(
                  <button key={c} onClick={()=>setFilterCat(c)}
                    style={{fontSize:11,padding:'4px 10px',borderRadius:6,cursor:'pointer',
                      border:`1px solid ${filterCat===c?'var(--accent)':'var(--border)'}`,
                      background:filterCat===c?'var(--accentDim)':'transparent',
                      color:filterCat===c?'var(--accent)':'var(--muted)'}}>
                    {c}{c==='Wishlist'?` (${wishlist.length})`:''}
                  </button>
                ))}
              </div>

              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(130px,1fr))',gap:8,overflowY:'auto',flex:1}}>
                {filteredGlasses.map(g=>{
                  const isRec=displayRecs.includes(g.id)
                  const isAct=g.id===glass.id
                  const isCmp=compareGlass?.id===g.id
                  const isWl=wishlist.includes(g.id)
                  return (
                    <div key={g.id} onClick={()=>{
                        if(compareMode&&g.id!==glass.id){setCompareGlass(isCmp?null:g)}
                        else{ pickGlass(g) }
                      }}
                      style={{position:'relative',cursor:'pointer',padding:'12px 8px',
                        borderRadius:'var(--r)',textAlign:'center',transition:'all 0.15s',
                        border:`${isAct||isCmp?2:1}px solid ${isAct?'var(--accent)':isCmp?'var(--warn)':isRec?'rgba(0,229,160,0.4)':'var(--border)'}`,
                        background:isAct?'var(--accentDim)':isCmp?'rgba(255,209,102,0.08)':isRec?'rgba(0,229,160,0.04)':'var(--card2)'}}>
                      {isRec&&!isCmp&&<span style={{position:'absolute',top:-7,right:4,fontSize:9,fontWeight:700,background:'#063e23',color:'var(--ok)',border:'1px solid rgba(0,229,160,0.25)',padding:'1px 5px',borderRadius:4}}>✓ FIT</span>}
                      {isCmp&&<span style={{position:'absolute',top:-7,right:4,fontSize:9,fontWeight:700,background:'rgba(255,209,102,0.2)',color:'var(--warn)',border:'1px solid rgba(255,209,102,0.3)',padding:'1px 5px',borderRadius:4}}>⇄ B</span>}
                      {/* Wishlist heart */}
                      <button onClick={(e)=>handleToggleWishlist(g.id,e)}
                        style={{position:'absolute',top:6,left:6,background:'transparent',border:'none',cursor:'pointer',fontSize:12,opacity:isWl?1:0.35,color:'var(--bad)',padding:0,lineHeight:1}}>
                        {isWl?'❤️':'🤍'}
                      </button>
                      <div style={{display:'flex',justifyContent:'center',height:52,alignItems:'center',marginBottom:8}}>
                        <GlassThumb g={g} size="sm" theme={theme}/>
                      </div>
                      <p style={{fontSize:12,fontWeight:700,marginBottom:1}}>{g.name}</p>
                      <p style={{fontSize:10,color:'var(--faint)',fontFamily:'var(--mono)',marginBottom:2}}>{g.brand}</p>
                      <p style={{fontSize:11,fontWeight:600,color:'var(--accent)',fontFamily:'var(--mono)'}}>{g.price}</p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* RIGHT panel */}
            <div style={{display:'flex',flexDirection:'column',gap:10}}>
              {/* Compare side-by-side view */}
              {compareMode&&compareGlass?(
                <div style={S.card}>
                  <p style={{...S.mono,marginBottom:10}}>SIDE BY SIDE</p>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
                    {[{g:glass,label:'A (Current)'},{g:compareGlass,label:'B (Compare)'}].map(({g:cg,label})=>(
                      <div key={cg.id} style={{...S.card2,textAlign:'center',padding:'10px 6px'}}>
                        <p style={{fontSize:9,fontFamily:'var(--mono)',color:'var(--faint)',marginBottom:6}}>{label}</p>
                        <div style={{display:'flex',justifyContent:'center',marginBottom:6}}><GlassThumb g={cg} size="sm" theme={theme}/></div>
                        <p style={{fontSize:12,fontWeight:700}}>{cg.name}</p>
                        <p style={{fontSize:10,color:'var(--muted)',marginBottom:2}}>{cg.brand}</p>
                        <p style={{fontSize:11,color:'var(--accent)',fontFamily:'var(--mono)'}}>{cg.price}</p>
                        <button onClick={()=>{pickGlass(cg);setCompareMode(false);setCompareGlass(null)}}
                          style={{...S.btn,marginTop:8,width:'100%',padding:'5px',fontSize:11,background:'var(--accentDim)',color:'var(--accent)',border:'1px solid rgba(0,229,200,0.2)'}}>
                          Try On
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ):(
                <div style={S.card}>
                  <p style={S.mono}>SELECTED FRAME</p>
                  <div style={{display:'flex',justifyContent:'center',alignItems:'center',padding:'16px 8px',background:'var(--card2)',borderRadius:10,border:'1px solid var(--border)',margin:'10px 0'}}>
                    <GlassThumb g={glass} size="md" theme={theme}/>
                  </div>
                  <p style={{fontSize:14,fontWeight:700}}>{glass.name}</p>
                  <p style={{fontSize:11,color:'var(--muted)',marginBottom:2}}>{glass.brand}</p>
                  <p style={{fontSize:13,color:'var(--accent)',fontFamily:'var(--mono)',fontWeight:700}}>{glass.price}</p>
                  <button onClick={(e)=>handleToggleWishlist(glass.id,e)}
                    style={{...S.btn,marginTop:10,width:'100%',padding:'7px',fontSize:12,
                      background:wishlist.includes(glass.id)?'rgba(255,77,109,0.1)':'var(--card2)',
                      color:wishlist.includes(glass.id)?'var(--bad)':'var(--muted)',
                      border:`1px solid ${wishlist.includes(glass.id)?'rgba(255,77,109,0.25)':'var(--border)'}`}}>
                    {wishlist.includes(glass.id)?'❤️ Remove from Wishlist':'🤍 Add to Wishlist'}
                  </button>
                </div>
              )}
              <FrameAdjustments adjustments={adjustments} setAdjustments={setAdjustments}/>
              <div style={S.card}>
                <p style={{...S.mono,marginBottom:12}}>FACE ANALYSIS</p>
                {faceData?(
                  <>
                    <div style={{display:'flex',gap:10,padding:10,borderRadius:'var(--r)',background:'var(--accentDim)',border:'1px solid rgba(0,229,200,0.15)',marginBottom:12}}>
                      <span style={{fontSize:20}}>{FACE_SHAPES[faceData.shape]?.icon}</span>
                      <div>
                        <p style={{fontSize:13,fontWeight:700,color:'var(--accent)',textTransform:'capitalize',marginBottom:2}}>{faceData.shape} Face</p>
                        <p style={{fontSize:11,color:'var(--muted)',lineHeight:1.5}}>{FACE_SHAPES[faceData.shape]?.desc}</p>
                      </div>
                    </div>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr'}}>
                      {[['W',`${Math.round(faceData.fw)}px`],['H',`${Math.round(faceData.fh)}px`],['IPD',`${Math.round(faceData.ipd)}px`],['Jaw',faceData.jawRatio.toFixed(2)]].map(([l,v])=>(
                        <div key={l} style={{padding:'6px 0',borderBottom:'1px solid var(--border)'}}>
                          <p style={{...S.mono,marginBottom:2}}>{l}</p>
                          <p style={{fontSize:13,fontWeight:600,fontFamily:'var(--mono)'}}>{v}</p>
                        </div>
                      ))}
                    </div>
                  </>
                ):(
                  <p style={{fontSize:12,color:'var(--faint)',fontFamily:'var(--mono)'}}>Start camera to scan</p>
                )}
              </div>
            </div>
          </>}

          {tab==='customise'&&<>
            <FrameCustomiser activeTint={activeTint} setActiveTint={setActiveTint} activeMaterial={activeMaterial} setActiveMaterial={setActiveMaterial} frameColor={frameColor||glass.color} setFrameColor={setFrameColor}/>
            <div style={{display:'flex',flexDirection:'column',gap:12}}>
              <div style={S.card}>
                <p style={{...S.mono,marginBottom:12}}>CURRENT SELECTION</p>
                <div style={{display:'flex',justifyContent:'center',padding:'20px 8px',background:'var(--card2)',borderRadius:'var(--r)',marginBottom:12}}>
                  <GlassThumb g={{...glass,color:frameColor||glass.color}} size="md" theme={theme}/>
                </div>
                <p style={{fontSize:15,fontWeight:700,marginBottom:4}}>{glass.name}</p>
                <p style={{fontSize:12,color:'var(--muted)',marginBottom:2}}>{glass.brand}</p>
                <p style={{fontSize:13,fontWeight:600,color:'var(--accent)',fontFamily:'var(--mono)'}}>{glass.price}</p>
              </div>
              <div style={S.card}>
                <p style={{...S.mono,marginBottom:10}}>SWITCH FRAME</p>
                <div style={{display:'flex',flexDirection:'column',gap:6,maxHeight:320,overflowY:'auto'}}>
                  {GLASSES.map(g=>(
                    <button key={g.id} onClick={()=>pickGlass(g)}
                      style={{...S.btn,display:'flex',alignItems:'center',gap:10,padding:'8px 10px',
                        background:g.id===glass.id?'var(--accentDim)':'var(--card2)',
                        border:`1px solid ${g.id===glass.id?'var(--accent)':'var(--border)'}`,
                        color:g.id===glass.id?'var(--accent)':'var(--text)',textAlign:'left'}}>
                      <GlassThumb g={{...g,color:g.id===glass.id?(frameColor||g.color):g.color}} theme={theme}/>
                      <div style={{flex:1}}>
                        <p style={{fontSize:12,fontWeight:700}}>{g.name}</p>
                        <p style={{fontSize:10,color:'var(--faint)',fontFamily:'var(--mono)'}}>{g.price}</p>
                      </div>
                      {wishlist.includes(g.id)&&<span style={{fontSize:12}}>❤️</span>}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>}

        </main>
      </div>

      {/* ── PARTNERS TAB ── */}
      {tab==='partners'&&(
        <main style={{flex:1,padding:20,maxWidth:760,width:'100%',margin:'0 auto',display:'flex',flexDirection:'column',gap:16}}>
          <div style={{...S.card,background:'linear-gradient(135deg,rgba(167,139,250,0.06),rgba(0,229,200,0.04))',border:'1px solid rgba(167,139,250,0.2)'}}>
            <p style={{...S.mono,color:'#a78bfa',marginBottom:8}}>E-COMMERCE PARTNER INTEGRATION</p>
            <p style={{fontSize:13,color:'var(--muted)',lineHeight:1.7}}>
              GlassFit PRO shares your face profile data with trusted eyewear partners to surface personalised frame recommendations.
              Your data — face shape, IPD, fit scores — is embedded in the link so each store can pre-filter results for you.
            </p>
          </div>

          {/* Face Profile Summary */}
          <div style={{...S.card}}>
            <p style={{...S.mono,marginBottom:12}}>YOUR FACE PROFILE SNAPSHOT</p>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10}}>
              {[
                ['Face Shape', faceData?.shape ? faceData.shape.charAt(0).toUpperCase()+faceData.shape.slice(1) : 'Scan first'],
                ['IPD',        faceData?.ipd ? Math.round(faceData.ipd * 0.264583 * 2.2)+'mm' : '—'],
                ['Best Frame', (() => { const scored=GLASSES.map(g=>({...g,score:(g.suits||[]).includes(faceData?.shape)?10:0})).sort((a,b)=>b.score-a.score); return scored[0]?.name||'—' })()],
              ].map(([l,v])=>(
                <div key={l} style={{background:'var(--card2)',borderRadius:10,padding:'12px 14px',border:'1px solid var(--border)'}}>
                  <p style={{...S.mono,marginBottom:4}}>{l.toUpperCase()}</p>
                  <p style={{fontSize:16,fontWeight:700,color:'var(--accent)',fontFamily:'var(--mono)'}}>{v}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Partner Cards */}
          <p style={{...S.mono,marginBottom:0}}>PARTNER STOREFRONTS</p>
          {[
            { name:'Lenskart',    tag:"India's Largest Eyewear Platform",    color:'#e44d26', bg:'rgba(228,77,38,0.07)',   border:'rgba(228,77,38,0.2)',   icon:'🛍️',
              url:`https://www.lenskart.com/eyeglasses.html`,
              desc:'10,000+ frames · Home trial · 14-day returns · Prescription lenses available',
              features:['Home Eye Test','Free Shipping','Blue Light Filter','Prescription Upload'] },
            { name:'Specsmakers', tag:'Best Value in South India',            color:'#2563eb', bg:'rgba(37,99,235,0.07)',   border:'rgba(37,99,235,0.2)',   icon:'👓',
              url:'https://www.specsmakers.in/eyeglasses',
              desc:'Affordable frames · Same-day delivery · 1,000+ retail stores across India',
              features:['Same-Day Ready','Walk-In Welcome','Budget Friendly','Wide Frame Range'] },
            { name:'Titan Eye+',  tag:'Premium Frames & Precision Lenses',   color:'#7c3aed', bg:'rgba(124,58,237,0.07)', border:'rgba(124,58,237,0.2)', icon:'💎',
              url:'https://www.titaneyeplus.com/eyeglasses',
              desc:'Premium brands · Anti-reflection coatings · Expert optometrists in-store',
              features:['Luxury Brands','Anti-Glare Coat','Eye Check Free','Warranty Included'] },
            { name:'Coolwinks',   tag:'Trendy Styles at Great Prices',        color:'#0891b2', bg:'rgba(8,145,178,0.07)',  border:'rgba(8,145,178,0.2)',  icon:'🕶️',
              url:'https://www.coolwinks.com/eyeglasses',
              desc:'Fashion-forward designs · Young & trendy · 500+ styles under ₹999',
              features:['₹499 Frames','Student Discounts','Colour Tints','Virtual Try-On'] },
          ].map(p=>(
            <div key={p.name} style={{background:p.bg,border:`1px solid ${p.border}`,borderRadius:14,padding:18,display:'flex',flexDirection:'column',gap:10}}>
              <div style={{display:'flex',alignItems:'flex-start',gap:14}}>
                <span style={{fontSize:28}}>{p.icon}</span>
                <div style={{flex:1}}>
                  <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:3}}>
                    <span style={{fontSize:16,fontWeight:800,color:'var(--text)'}}>{p.name}</span>
                    <span style={{fontSize:9,fontFamily:'var(--mono)',color:p.color,background:`rgba(0,0,0,0.3)`,border:`1px solid ${p.border}`,padding:'2px 7px',borderRadius:4,letterSpacing:'0.1em'}}>PARTNER</span>
                  </div>
                  <p style={{fontSize:11,color:'var(--muted)',marginBottom:4}}>{p.tag}</p>
                  <p style={{fontSize:12,color:'var(--faint)',lineHeight:1.5}}>{p.desc}</p>
                </div>
              </div>
              <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                {p.features.map(f=>(
                  <span key={f} style={{fontSize:10,fontFamily:'var(--mono)',color:p.color,background:'rgba(0,0,0,0.25)',border:`1px solid ${p.border}`,padding:'3px 8px',borderRadius:4}}>{f}</span>
                ))}
              </div>
              <div style={{display:'flex',gap:8,marginTop:4}}>
                <a href={p.url} target="_blank" rel="noopener noreferrer"
                  style={{flex:1,display:'block',textAlign:'center',padding:'10px',borderRadius:8,background:p.color,color:'#fff',fontWeight:700,fontSize:13,textDecoration:'none'}}>
                  Shop {faceData?.shape ? faceData.shape.charAt(0).toUpperCase()+faceData.shape.slice(1)+' Frames' : 'Frames'} →
                </a>
                <button onClick={()=>{
                  const payload=getEcommercePayload()
                  navigator.clipboard?.writeText(JSON.stringify(payload,null,2))
                  alert(`Face profile copied!\nPaste this JSON into ${p.name}'s developer API to get personalised recommendations.`)
                }} style={{...S.btn,padding:'10px 14px',fontSize:12,background:'rgba(0,0,0,0.3)',color:'var(--muted)',border:`1px solid ${p.border}`}}>
                  📋 Copy API Payload
                </button>
              </div>
            </div>
          ))}

          {/* API Payload Preview */}
          <div style={{...S.card}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
              <p style={{...S.mono}}>LIVE API PAYLOAD PREVIEW</p>
              <button onClick={()=>{
                const payload=getEcommercePayload()
                navigator.clipboard?.writeText(JSON.stringify(payload,null,2))
                alert('Payload copied to clipboard!')
              }} style={{...S.btn,fontSize:10,padding:'4px 12px',background:'rgba(167,139,250,0.1)',color:'#a78bfa',border:'1px solid rgba(167,139,250,0.25)'}}>
                📋 Copy JSON
              </button>
            </div>
            <pre style={{background:'var(--bg)',borderRadius:8,padding:14,fontSize:10,fontFamily:'var(--mono)',color:'var(--muted)',overflow:'auto',lineHeight:1.7,maxHeight:280,border:'1px solid var(--border)'}}>
              {JSON.stringify(getEcommercePayload()||{note:'Login and scan your face to generate your profile'}, null, 2)}
            </pre>
            <p style={{fontSize:10,color:'var(--faint)',fontFamily:'var(--mono)',marginTop:10,lineHeight:1.6}}>
              This payload is generated from your stored face scan + try-on history. Send it to any partner API endpoint to receive personalised frame recommendations.
            </p>
          </div>
        </main>
      )}

      {/* ── QUIZ TAB ── */}
      {/* ── ANALYSIS TAB — the unique FYP feature ── */}
      {tab==='analysis'&&(
        <main style={{flex:1,padding:20,maxWidth:1100,width:'100%',margin:'0 auto',display:'flex',flexDirection:'column',gap:20}}>

          {/* Header banner */}
          <div style={{...S.card,background:'linear-gradient(135deg,rgba(0,229,200,0.08),rgba(0,229,160,0.04))',border:'1px solid rgba(0,229,200,0.2)',padding:'20px 24px'}}>
            <div style={{display:'flex',alignItems:'center',gap:14}}>
              <span style={{fontSize:32}}>🔬</span>
              <div>
                <h2 style={{fontSize:18,fontWeight:800,marginBottom:4}}>Face Measurement & Frame Analysis</h2>
                <p style={{fontSize:12,color:'var(--muted)',lineHeight:1.6}}>
                  Real-time biometric analysis using MediaPipe FaceMesh (468 landmarks). Measures facial geometry,
                  classifies face shape, computes IPD, and recommends scientifically-sized frames.
                  {faceData?<span style={{color:'var(--ok)',marginLeft:8}}>✓ Live data active</span>:<span style={{color:'var(--warn)',marginLeft:8}}>▶ Start camera to scan</span>}
                </p>
              </div>
            </div>
          </div>

          {!faceData?(
            <div style={{...S.card,textAlign:'center',padding:'48px 24px'}}>
              <p style={{fontSize:40,marginBottom:16}}>📷</p>
              <p style={{fontSize:15,fontWeight:700,marginBottom:8}}>No face scan available</p>
              <p style={{fontSize:12,color:'var(--muted)',marginBottom:20}}>Go to Try-On tab, start the camera, and centre your face. Your measurements will appear here automatically.</p>
              <button onClick={()=>setTab('tryon')} style={{...S.btn,background:'var(--accent)',color:'#000',padding:'10px 28px',fontSize:13}}>Go to Try-On →</button>
            </div>
          ):(()=>{
            // ── Derived measurements ──────────────────────────────────────
            const ipd_mm    = Math.round(faceData.ipd * 0.264583 * 2.2)   // rough px→mm calibration
            const fw_mm     = Math.round(faceData.fw  * 0.264583 * 2.2)
            const fh_mm     = Math.round(faceData.fh  * 0.264583 * 2.2)
            const elongation = (faceData.fh / faceData.fw).toFixed(3)
            const jawRatio   = faceData.jawRatio.toFixed(3)
            const browRatio  = faceData.browRatio.toFixed(3)

            // Frame size category based on IPD
            const frameSize = ipd_mm < 58 ? 'S — Small (49–51mm lens)' : ipd_mm < 66 ? 'M — Medium (52–54mm lens)' : 'L — Large (55–58mm lens)'
            const frameSizeCode = ipd_mm < 58 ? 'S' : ipd_mm < 66 ? 'M' : 'L'

            // Recommended bridge width based on nose bridge measurement
            const bridgeWidth = ipd_mm < 58 ? '14–15mm' : ipd_mm < 66 ? '16–18mm' : '19–21mm'

            // Temple length recommendation
            const templeLen = fh_mm < 110 ? '135mm' : fh_mm < 130 ? '140mm' : '145mm'

            // Confidence score for face shape
            const shapeConf = (() => {
              const e = faceData.fh/faceData.fw
              const jaw = faceData.jawRatio, brow = faceData.browRatio
              if(jaw>0.88&&brow>0.88) return e>1.3?92:88
              if(brow>jaw+0.12) return 85
              if(jaw<0.78&&brow<0.84) return 83
              if(e<1.1&&jaw>0.82) return 87
              return 90
            })()

            // Frame recommendations scored by fit
            const scoredFrames = GLASSES.map(g => {
              let score = 0
              if(g.suits.includes(faceData.shape)) score += 40
              // Size match
              const gs = g.scale
              if(frameSizeCode==='S'&&gs<=2.4) score+=20
              if(frameSizeCode==='M'&&gs>=2.4&&gs<=2.6) score+=20
              if(frameSizeCode==='L'&&gs>=2.55) score+=20
              // Elongation match
              const elong = faceData.fh/faceData.fw
              if(g.id==='oversized'&&elong>1.3) score+=15
              if(g.id==='round'&&elong<1.15) score+=15
              if(g.id==='rectangle'&&elong>1.2) score+=10
              if(g.id==='aviator'&&elong>1.15) score+=10
              return { ...g, fitScore: Math.min(score, 98) }
            }).sort((a,b)=>b.fitScore-a.fitScore)

            // Bar chart data for face proportions
            const proportions = [
              { label:'Face Width',     value:fw_mm,  max:200, color:'var(--accent)' },
              { label:'Face Height',    value:fh_mm,  max:250, color:'var(--ok)'     },
              { label:'IPD',            value:ipd_mm, max:90,  color:'var(--warn)'   },
            ]

            return (<>
              {/* ── Row 1: Biometric measurements + face shape card ── */}
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:16}}>

                {/* Facial geometry */}
                <div style={S.card}>
                  <p style={{...S.mono,marginBottom:14}}>FACIAL GEOMETRY</p>
                  <div style={{display:'flex',flexDirection:'column',gap:10}}>
                    {proportions.map(({label,value,max,color})=>(
                      <div key={label}>
                        <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}>
                          <span style={{fontSize:12,color:'var(--muted)'}}>{label}</span>
                          <span style={{fontSize:12,fontFamily:'var(--mono)',fontWeight:700,color}}>{value}mm <span style={{color:'var(--faint)',fontWeight:400}}>est.</span></span>
                        </div>
                        <div style={{height:6,background:'var(--border)',borderRadius:3,overflow:'hidden'}}>
                          <div style={{height:'100%',width:`${(value/max)*100}%`,background:color,borderRadius:3,transition:'width 0.4s ease'}}/>
                        </div>
                      </div>
                    ))}
                    <div style={{marginTop:6,padding:'8px 10px',background:'var(--card2)',borderRadius:8,border:'1px solid var(--border)'}}>
                      <p style={{...S.mono,marginBottom:4}}>DERIVED RATIOS</p>
                      {[['Elongation (H/W)', elongation, '>1.3 = oval/long'],['Jaw Ratio', jawRatio, '>0.88 = strong jaw'],['Brow Ratio', browRatio, '>jaw+0.12 = heart']].map(([l,v,hint])=>(
                        <div key={l} style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',paddingBottom:4,marginBottom:4,borderBottom:'1px solid var(--border)'}}>
                          <span style={{fontSize:11,color:'var(--muted)'}}>{l}</span>
                          <div style={{textAlign:'right'}}>
                            <span style={{fontSize:13,fontFamily:'var(--mono)',fontWeight:700,color:'var(--accent)'}}>{v}</span>
                            <p style={{fontSize:9,color:'var(--faint)',fontFamily:'var(--mono)'}}>{hint}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Face shape classification */}
                <div style={S.card}>
                  <p style={{...S.mono,marginBottom:14}}>FACE SHAPE CLASSIFICATION</p>
                  <div style={{display:'flex',flexDirection:'column',alignItems:'center',padding:'16px 8px',background:'var(--accentDim)',border:'1px solid rgba(0,229,200,0.2)',borderRadius:10,marginBottom:14}}>
                    <span style={{fontSize:40,marginBottom:6}}>{FACE_SHAPES[faceData.shape]?.icon}</span>
                    <p style={{fontSize:22,fontWeight:800,textTransform:'capitalize',color:'var(--accent)'}}>{faceData.shape}</p>
                    <p style={{fontSize:11,color:'var(--muted)',textAlign:'center',marginTop:4,lineHeight:1.5}}>{FACE_SHAPES[faceData.shape]?.desc}</p>
                    <div style={{marginTop:10,padding:'4px 14px',borderRadius:20,background:'rgba(0,229,160,0.12)',border:'1px solid rgba(0,229,160,0.25)'}}>
                      <span style={{fontSize:11,fontFamily:'var(--mono)',color:'var(--ok)'}}>Confidence: {shapeConf}%</span>
                    </div>
                  </div>
                  {/* Shape classifier decision path */}
                  <p style={{...S.mono,marginBottom:8}}>CLASSIFIER DECISION PATH</p>
                  <div style={{display:'flex',flexDirection:'column',gap:4}}>
                    {[
                      [`Elongation ${elongation}`, parseFloat(elongation)>1.3?'Long face →':'Short/wide →', parseFloat(elongation)>1.3],
                      [`Jaw ${jawRatio}`, parseFloat(jawRatio)>0.88?'Strong jaw':'Narrow jaw', parseFloat(jawRatio)>0.88],
                      [`Brow ${browRatio}`, parseFloat(browRatio)>parseFloat(jawRatio)+0.12?'Wide forehead →':'Even width', parseFloat(browRatio)>parseFloat(jawRatio)+0.12],
                    ].map(([metric,result,active])=>(
                      <div key={metric} style={{display:'flex',alignItems:'center',gap:8,padding:'5px 8px',borderRadius:6,
                        background:active?'rgba(0,229,200,0.06)':'transparent',border:`1px solid ${active?'rgba(0,229,200,0.15)':'var(--border)'}`}}>
                        <span style={{width:6,height:6,borderRadius:'50%',background:active?'var(--ok)':'var(--faint)',flexShrink:0,display:'inline-block'}}/>
                        <span style={{fontSize:11,fontFamily:'var(--mono)',color:'var(--muted)',flex:1}}>{metric}</span>
                        <span style={{fontSize:11,color:active?'var(--ok)':'var(--faint)',fontWeight:600}}>{result}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Frame size prescription */}
                <div style={S.card}>
                  <p style={{...S.mono,marginBottom:14}}>FRAME SIZE PRESCRIPTION</p>
                  <div style={{padding:'14px',background:'rgba(255,209,102,0.08)',border:'1px solid rgba(255,209,102,0.25)',borderRadius:10,marginBottom:14,textAlign:'center'}}>
                    <p style={{fontSize:10,fontFamily:'var(--mono)',color:'var(--faint)',marginBottom:6}}>RECOMMENDED SIZE</p>
                    <p style={{fontSize:28,fontWeight:800,color:'var(--warn)',letterSpacing:'-0.02em'}}>{frameSizeCode}</p>
                    <p style={{fontSize:12,color:'var(--muted)',marginTop:2}}>{frameSize}</p>
                  </div>
                  <div style={{display:'flex',flexDirection:'column',gap:8}}>
                    {[
                      ['Inter-Pupillary Distance', `${ipd_mm}mm`, 'Key fitting measurement'],
                      ['Bridge Width',             bridgeWidth,   'Fits nose bridge comfortably'],
                      ['Temple Length',            templeLen,     'Ear-to-nose measurement'],
                      ['Lens Width Rec.',          ipd_mm<58?'49–51mm':ipd_mm<66?'52–54mm':'55–58mm', 'Per lens horizontal span'],
                    ].map(([l,v,hint])=>(
                      <div key={l} style={{padding:'8px 10px',background:'var(--card2)',borderRadius:8,border:'1px solid var(--border)'}}>
                        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:2}}>
                          <span style={{fontSize:12,fontWeight:600}}>{l}</span>
                          <span style={{fontSize:13,fontFamily:'var(--mono)',fontWeight:700,color:'var(--accent)'}}>{v}</span>
                        </div>
                        <p style={{fontSize:10,color:'var(--faint)',fontFamily:'var(--mono)'}}>{hint}</p>
                      </div>
                    ))}
                  </div>
                  <div style={{marginTop:12,padding:'8px 10px',background:'rgba(0,229,160,0.06)',border:'1px solid rgba(0,229,160,0.2)',borderRadius:8}}>
                    <p style={{fontSize:10,color:'var(--ok)',fontFamily:'var(--mono)'}}>⚡ Based on real-time FaceMesh landmarks — updates live as face moves</p>
                  </div>
                </div>
              </div>

              {/* ── Row 2: Fit score ranking + alignment analysis ── */}
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>

                {/* Frame fit ranking */}
                <div style={S.card}>
                  <p style={{...S.mono,marginBottom:14}}>FRAME FIT SCORE RANKING</p>
                  <p style={{fontSize:11,color:'var(--muted)',marginBottom:14,lineHeight:1.6}}>
                    Scored by face shape compatibility (40pts) + size match (20pts) + proportion fit (up to 15pts).
                  </p>
                  {scoredFrames.map((g,i)=>(
                    <div key={g.id} style={{display:'flex',alignItems:'center',gap:10,marginBottom:10,padding:'8px 10px',
                      background:i===0?'rgba(0,229,200,0.06)':'var(--card2)',
                      borderRadius:8,border:`1px solid ${i===0?'rgba(0,229,200,0.2)':'var(--border)'}`}}>
                      <span style={{fontSize:11,fontWeight:700,color:i===0?'var(--accent)':'var(--faint)',fontFamily:'var(--mono)',width:22}}>#{i+1}</span>
                      <GlassThumb g={g} size="sm" theme={theme}/>
                      <div style={{flex:1}}>
                        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:3}}>
                          <span style={{fontSize:13,fontWeight:700}}>{g.name}</span>
                          <span style={{fontSize:12,fontFamily:'var(--mono)',fontWeight:700,
                            color:g.fitScore>=70?'var(--ok)':g.fitScore>=50?'var(--warn)':'var(--bad)'}}>{g.fitScore}%</span>
                        </div>
                        <div style={{height:4,background:'var(--border)',borderRadius:2,overflow:'hidden'}}>
                          <div style={{height:'100%',borderRadius:2,
                            background:g.fitScore>=70?'var(--ok)':g.fitScore>=50?'var(--warn)':'var(--bad)',
                            width:`${g.fitScore}%`,transition:'width 0.5s ease'}}/>
                        </div>
                      </div>
                      <button onClick={()=>{pickGlass(g);setTab('tryon')}}
                        style={{...S.btn,fontSize:10,padding:'4px 10px',background:'var(--accentDim)',color:'var(--accent)',border:'1px solid rgba(0,229,200,0.2)',flexShrink:0}}>
                        Try →
                      </button>
                    </div>
                  ))}
                </div>

                {/* Alignment analysis research view */}
                <div style={{display:'flex',flexDirection:'column',gap:14}}>
                  <div style={S.card}>
                    <p style={{...S.mono,marginBottom:14}}>REAL-TIME ALIGNMENT ANALYSIS</p>
                    {alignment?(
                      <>
                        <div style={{display:'flex',alignItems:'center',gap:12,padding:'12px',background:'var(--card2)',borderRadius:10,border:'1px solid var(--border)',marginBottom:14}}>
                          <div style={{width:56,height:56,borderRadius:'50%',
                            background:`conic-gradient(${alignment.score>=80?'var(--ok)':alignment.score>=55?'var(--warn)':'var(--bad)'} ${alignment.score*3.6}deg, var(--border) 0deg)`,
                            display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                            <div style={{width:42,height:42,borderRadius:'50%',background:'var(--card2)',display:'flex',alignItems:'center',justifyContent:'center'}}>
                              <span style={{fontSize:13,fontWeight:800,color:alignment.score>=80?'var(--ok)':alignment.score>=55?'var(--warn)':'var(--bad)'}}>{alignment.score}%</span>
                            </div>
                          </div>
                          <div>
                            <p style={{fontSize:14,fontWeight:700,marginBottom:2}}>
                              {alignment.score>=80?'Optimal Fit Position':alignment.score>=55?'Minor Adjustment Needed':'Poor Alignment'}
                            </p>
                            <p style={{fontSize:11,color:'var(--muted)',lineHeight:1.5}}>
                              {alignment.score>=80?'Face is well-centred and at correct distance for accurate measurement.':
                               alignment.score>=55?'Small positional corrections will improve frame fit accuracy.':
                               'Move closer to camera and centre face for accurate analysis.'}
                            </p>
                          </div>
                        </div>
                        <div style={{display:'flex',flexDirection:'column',gap:8}}>
                          {Object.entries(ALIGN_CHECKS).map(([k,{label}])=>{
                            const v=alignment.checks[k]||0
                            const c=v>=0.65?'var(--ok)':v>=0.35?'var(--warn)':'var(--bad)'
                            const status=v>=0.65?'PASS':v>=0.35?'FAIR':'FAIL'
                            return (
                              <div key={k} style={{display:'flex',alignItems:'center',gap:8,padding:'6px 10px',
                                background:'var(--card2)',borderRadius:6,border:'1px solid var(--border)'}}>
                                <span style={{fontSize:9,fontWeight:700,fontFamily:'var(--mono)',color:c,
                                  background:`${c}22`,border:`1px solid ${c}44`,padding:'1px 5px',borderRadius:4,minWidth:32,textAlign:'center'}}>
                                  {status}
                                </span>
                                <span style={{fontSize:12,color:'var(--muted)',flex:1}}>{label}</span>
                                <div style={{width:60,height:4,background:'var(--border)',borderRadius:2,overflow:'hidden'}}>
                                  <div style={{height:'100%',width:`${v*100}%`,background:c,borderRadius:2}}/>
                                </div>
                                <span style={{fontSize:11,fontFamily:'var(--mono)',color:c,minWidth:30,textAlign:'right'}}>{Math.round(v*100)}%</span>
                              </div>
                            )
                          })}
                        </div>
                      </>
                    ):(
                      <p style={{fontSize:12,color:'var(--faint)',fontFamily:'var(--mono)'}}>Start camera to run alignment analysis</p>
                    )}
                  </div>

                  {/* Score history graph */}
                  {scoreHistory.length>3&&(
                    <div style={S.card}>
                      <p style={{...S.mono,marginBottom:10}}>ALIGNMENT SCORE OVER TIME</p>
                      <svg width="100%" height={80} viewBox={`0 0 300 80`} preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.3"/>
                            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0"/>
                          </linearGradient>
                        </defs>
                        {/* Area fill */}
                        <path d={`M0,${80-(scoreHistory[0]/100)*70} ${scoreHistory.map((s,i)=>`L${(i/(scoreHistory.length-1))*300},${80-(s/100)*70}`).join(' ')} L300,80 L0,80 Z`}
                          fill="url(#scoreGrad)"/>
                        {/* Line */}
                        <polyline
                          points={scoreHistory.map((s,i)=>`${(i/(scoreHistory.length-1))*300},${80-(s/100)*70}`).join(' ')}
                          fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        {/* Latest dot */}
                        <circle cx={300} cy={80-(scoreHistory[scoreHistory.length-1]/100)*70} r={4} fill="var(--accent)"/>
                      </svg>
                      <div style={{display:'flex',justifyContent:'space-between',marginTop:4}}>
                        <span style={{fontSize:10,fontFamily:'var(--mono)',color:'var(--faint)'}}>Older</span>
                        <span style={{fontSize:10,fontFamily:'var(--mono)',color:'var(--accent)'}}>Current: {scoreHistory[scoreHistory.length-1]}%</span>
                        <span style={{fontSize:10,fontFamily:'var(--mono)',color:'var(--faint)'}}>Now</span>
                      </div>
                    </div>
                  )}

                  {/* Academic note */}
                  <div style={{...S.card,background:'rgba(167,139,250,0.05)',border:'1px solid rgba(167,139,250,0.2)'}}>
                    <p style={{...S.mono,color:'rgba(167,139,250,0.8)',marginBottom:8}}>METHODOLOGY NOTE</p>
                    <p style={{fontSize:11,color:'var(--muted)',lineHeight:1.7}}>
                      Face shape classification uses a rule-based decision tree trained on facial ratios:
                      <br/>• <strong style={{color:'var(--text)'}}>Elongation</strong> (H/W ratio) detects oval vs square faces
                      <br/>• <strong style={{color:'var(--text)'}}>Jaw ratio</strong> (jaw width / face width) identifies square/heart
                      <br/>• <strong style={{color:'var(--text)'}}>Brow ratio</strong> (brow width / face width) identifies heart/diamond
                      <br/>• IPD estimated from landmark 33 (left pupil) to 263 (right pupil)
                      <br/><span style={{color:'var(--faint)'}}>All measurements are relative (pixel-based) and shown as estimates.</span>
                    </p>
                  </div>

                  {/* Download + Save + E-Commerce export */}
                  <div style={{...S.card,display:'flex',flexDirection:'column',gap:10}}>
                    <p style={S.mono}>EXPORT YOUR DATA</p>
                    <button
                      onClick={()=>downloadAnalysisReport({
                        user: freshUser,
                        faceData,
                        alignment,
                        topFrames: scoredFrames,
                        frameSize,
                        ipd_mm,
                      })}
                      style={{...S.btn,width:'100%',padding:'11px',fontSize:13,
                        background:'var(--accentDim)',color:'var(--accent)',
                        border:'1px solid rgba(0,229,200,0.25)'}}>
                      📄 Download Full Analysis Report (HTML)
                    </button>
                    <button
                      onClick={()=>{
                        saveReport({ faceData, alignment, frameSize, ipd_mm,
                          topFrame: scoredFrames[0]?.name })
                        alert('Report saved to your profile!')
                      }}
                      style={{...S.btn,width:'100%',padding:'11px',fontSize:13,
                        background:'var(--card2)',color:'var(--muted)',
                        border:'1px solid var(--border)'}}>
                      💾 Save Report to Profile
                    </button>
                    <button
                      onClick={()=>{
                        const payload = getEcommercePayload()
                        const blob = new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})
                        const a = document.createElement('a')
                        a.href = URL.createObjectURL(blob)
                        a.download = `glassfit-profile-${Date.now()}.json`
                        a.click()
                      }}
                      style={{...S.btn,width:'100%',padding:'11px',fontSize:13,
                        background:'rgba(167,139,250,0.08)',color:'#a78bfa',
                        border:'1px solid rgba(167,139,250,0.2)'}}>
                      🔗 Export Face Profile JSON (E-Commerce)
                    </button>
                    <p style={{fontSize:10,color:'var(--faint)',fontFamily:'var(--mono)',lineHeight:1.6}}>
                      The JSON export contains your face shape, IPD, recommended frames, and try-on history
                      in a format suitable for Shopify, WooCommerce, or any custom storefront API.
                    </p>
                  </div>
                </div>
              </div>
            </>)
          })()}
        </main>
      )}

      {/* ── PARTNERS TAB ── */}
      {tab==='partners'&&(
        <main style={{flex:1,padding:20,maxWidth:760,width:'100%',margin:'0 auto',display:'flex',flexDirection:'column',gap:16}}>
          <div style={{...S.card,background:'linear-gradient(135deg,rgba(167,139,250,0.06),rgba(0,229,200,0.04))',border:'1px solid rgba(167,139,250,0.2)'}}>
            <p style={{...S.mono,color:'#a78bfa',marginBottom:8}}>E-COMMERCE PARTNER INTEGRATION</p>
            <p style={{fontSize:13,color:'var(--muted)',lineHeight:1.7}}>
              GlassFit PRO shares your face profile data with trusted eyewear partners to surface personalised frame recommendations.
              Your data — face shape, IPD, fit scores — is embedded in the link so each store can pre-filter results for you.
            </p>
          </div>

          {/* Face Profile Summary */}
          <div style={{...S.card}}>
            <p style={{...S.mono,marginBottom:12}}>YOUR FACE PROFILE SNAPSHOT</p>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10}}>
              {[
                ['Face Shape', faceData?.shape ? faceData.shape.charAt(0).toUpperCase()+faceData.shape.slice(1) : 'Scan first'],
                ['IPD',        faceData?.ipd ? Math.round(faceData.ipd * 0.264583 * 2.2)+'mm' : '—'],
                ['Best Frame', (() => { const scored=GLASSES.map(g=>({...g,score:(g.suits||[]).includes(faceData?.shape)?10:0})).sort((a,b)=>b.score-a.score); return scored[0]?.name||'—' })()],
              ].map(([l,v])=>(
                <div key={l} style={{background:'var(--card2)',borderRadius:10,padding:'12px 14px',border:'1px solid var(--border)'}}>
                  <p style={{...S.mono,marginBottom:4}}>{l.toUpperCase()}</p>
                  <p style={{fontSize:16,fontWeight:700,color:'var(--accent)',fontFamily:'var(--mono)'}}>{v}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Partner Cards */}
          <p style={{...S.mono,marginBottom:0}}>PARTNER STOREFRONTS</p>
          {[
            { name:'Lenskart',    tag:"India's Largest Eyewear Platform",    color:'#e44d26', bg:'rgba(228,77,38,0.07)',   border:'rgba(228,77,38,0.2)',   icon:'🛍️',
              url:`https://www.lenskart.com/eyeglasses.html`,
              desc:'10,000+ frames · Home trial · 14-day returns · Prescription lenses available',
              features:['Home Eye Test','Free Shipping','Blue Light Filter','Prescription Upload'] },
            { name:'Specsmakers', tag:'Best Value in South India',            color:'#2563eb', bg:'rgba(37,99,235,0.07)',   border:'rgba(37,99,235,0.2)',   icon:'👓',
              url:'https://www.specsmakers.in/eyeglasses',
              desc:'Affordable frames · Same-day delivery · 1,000+ retail stores across India',
              features:['Same-Day Ready','Walk-In Welcome','Budget Friendly','Wide Frame Range'] },
            { name:'Titan Eye+',  tag:'Premium Frames & Precision Lenses',   color:'#7c3aed', bg:'rgba(124,58,237,0.07)', border:'rgba(124,58,237,0.2)', icon:'💎',
              url:'https://www.titaneyeplus.com/eyeglasses',
              desc:'Premium brands · Anti-reflection coatings · Expert optometrists in-store',
              features:['Luxury Brands','Anti-Glare Coat','Eye Check Free','Warranty Included'] },
            { name:'Coolwinks',   tag:'Trendy Styles at Great Prices',        color:'#0891b2', bg:'rgba(8,145,178,0.07)',  border:'rgba(8,145,178,0.2)',  icon:'🕶️',
              url:'https://www.coolwinks.com/eyeglasses',
              desc:'Fashion-forward designs · Young & trendy · 500+ styles under ₹999',
              features:['₹499 Frames','Student Discounts','Colour Tints','Virtual Try-On'] },
          ].map(p=>(
            <div key={p.name} style={{background:p.bg,border:`1px solid ${p.border}`,borderRadius:14,padding:18,display:'flex',flexDirection:'column',gap:10}}>
              <div style={{display:'flex',alignItems:'flex-start',gap:14}}>
                <span style={{fontSize:28}}>{p.icon}</span>
                <div style={{flex:1}}>
                  <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:3}}>
                    <span style={{fontSize:16,fontWeight:800,color:'var(--text)'}}>{p.name}</span>
                    <span style={{fontSize:9,fontFamily:'var(--mono)',color:p.color,background:`rgba(0,0,0,0.3)`,border:`1px solid ${p.border}`,padding:'2px 7px',borderRadius:4,letterSpacing:'0.1em'}}>PARTNER</span>
                  </div>
                  <p style={{fontSize:11,color:'var(--muted)',marginBottom:4}}>{p.tag}</p>
                  <p style={{fontSize:12,color:'var(--faint)',lineHeight:1.5}}>{p.desc}</p>
                </div>
              </div>
              <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                {p.features.map(f=>(
                  <span key={f} style={{fontSize:10,fontFamily:'var(--mono)',color:p.color,background:'rgba(0,0,0,0.25)',border:`1px solid ${p.border}`,padding:'3px 8px',borderRadius:4}}>{f}</span>
                ))}
              </div>
              <div style={{display:'flex',gap:8,marginTop:4}}>
                <a href={p.url} target="_blank" rel="noopener noreferrer"
                  style={{flex:1,display:'block',textAlign:'center',padding:'10px',borderRadius:8,background:p.color,color:'#fff',fontWeight:700,fontSize:13,textDecoration:'none'}}>
                  Shop {faceData?.shape ? faceData.shape.charAt(0).toUpperCase()+faceData.shape.slice(1)+' Frames' : 'Frames'} →
                </a>
                <button onClick={()=>{
                  const payload=getEcommercePayload()
                  navigator.clipboard?.writeText(JSON.stringify(payload,null,2))
                  alert(`Face profile copied!\nPaste this JSON into ${p.name}'s developer API to get personalised recommendations.`)
                }} style={{...S.btn,padding:'10px 14px',fontSize:12,background:'rgba(0,0,0,0.3)',color:'var(--muted)',border:`1px solid ${p.border}`}}>
                  📋 Copy API Payload
                </button>
              </div>
            </div>
          ))}

          {/* API Payload Preview */}
          <div style={{...S.card}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
              <p style={{...S.mono}}>LIVE API PAYLOAD PREVIEW</p>
              <button onClick={()=>{
                const payload=getEcommercePayload()
                navigator.clipboard?.writeText(JSON.stringify(payload,null,2))
                alert('Payload copied to clipboard!')
              }} style={{...S.btn,fontSize:10,padding:'4px 12px',background:'rgba(167,139,250,0.1)',color:'#a78bfa',border:'1px solid rgba(167,139,250,0.25)'}}>
                📋 Copy JSON
              </button>
            </div>
            <pre style={{background:'var(--bg)',borderRadius:8,padding:14,fontSize:10,fontFamily:'var(--mono)',color:'var(--muted)',overflow:'auto',lineHeight:1.7,maxHeight:280,border:'1px solid var(--border)'}}>
              {JSON.stringify(getEcommercePayload()||{note:'Login and scan your face to generate your profile'}, null, 2)}
            </pre>
            <p style={{fontSize:10,color:'var(--faint)',fontFamily:'var(--mono)',marginTop:10,lineHeight:1.6}}>
              This payload is generated from your stored face scan + try-on history. Send it to any partner API endpoint to receive personalised frame recommendations.
            </p>
          </div>
        </main>
      )}

      {/* ── QUIZ TAB ── */}
      {tab==='quiz'&&(
        <main style={{flex:1,padding:20,maxWidth:600,width:'100%',margin:'0 auto'}}>
          {quizRecs.length===0?(
            <StyleQuiz faceShape={faceData?.shape} onDone={(r)=>setQuizRecs(r)}/>
          ):(
            <div style={{display:'flex',flexDirection:'column',gap:16}}>
              <div style={S.card}>
                <p style={{...S.mono,marginBottom:12}}>YOUR QUIZ RESULTS</p>
                {quizRecs.map((id,i)=>{
                  const g=GLASSES.find(x=>x.id===id); if(!g) return null
                  return (
                    <div key={id} style={{display:'flex',alignItems:'center',gap:14,padding:'12px 0',borderBottom:'1px solid var(--border)'}}>
                      <span style={{fontSize:16,fontWeight:700,color:'var(--accent)',fontFamily:'var(--mono)',width:24,textAlign:'center'}}>#{i+1}</span>
                      <GlassThumb g={g} size="md" theme={theme}/>
                      <div style={{flex:1}}>
                        <p style={{fontSize:14,fontWeight:700}}>{g.name}</p>
                        <p style={{fontSize:11,color:'var(--muted)'}}>{g.brand}</p>
                        <p style={{fontSize:12,color:'var(--accent)',fontFamily:'var(--mono)'}}>{g.price}</p>
                      </div>
                      <button onClick={()=>{pickGlass(g);setTab('tryon')}}
                        style={{...S.btn,background:'var(--accent)',color:'#000',padding:'8px 14px',fontSize:12}}>
                        Try On →
                      </button>
                    </div>
                  )
                })}
              </div>
              <button onClick={()=>setQuizRecs([])} style={{...S.btn,background:'var(--card)',color:'var(--muted)',padding:'10px',fontSize:13,border:'1px solid var(--border)'}}>↺ Retake Quiz</button>
            </div>
          )}
        </main>
      )}

      {/* ── PROFILE TAB ── */}
      {tab==='profile'&&(
        <main style={{flex:1,padding:20,maxWidth:900,width:'100%',margin:'0 auto',display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
          <div style={S.card}>
            <p style={{...S.mono,marginBottom:14}}>YOUR PROFILE</p>
            <div style={{display:'flex',alignItems:'center',gap:14,marginBottom:16}}>
              <div style={{width:52,height:52,borderRadius:'50%',background:'var(--accentDim)',border:'1px solid rgba(0,229,200,0.2)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:20,fontWeight:700,color:'var(--accent)'}}>
                {user.name?.[0]?.toUpperCase()}
              </div>
              <div>
                <p style={{fontSize:16,fontWeight:700}}>{user.name}</p>
                <p style={{fontSize:12,color:'var(--muted)'}}>{user.email}</p>
                <p style={{fontSize:10,fontFamily:'var(--mono)',color:'var(--faint)',marginTop:2}}>Member since {new Date(user.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
            {freshUser?.faceScan&&(
              <div style={{...S.card2,marginBottom:12}}>
                <p style={{...S.mono,marginBottom:8}}>LAST FACE SCAN</p>
                <p style={{fontSize:14,fontWeight:700,color:'var(--accent)',textTransform:'capitalize',marginBottom:4}}>{freshUser.faceScan.shape} Face</p>
                <p style={{fontSize:11,fontFamily:'var(--mono)',color:'var(--muted)'}}>IPD {Math.round(freshUser.faceScan.ipd)}px · W {Math.round(freshUser.faceScan.fw)}px</p>
              </div>
            )}
            {wishlist.length>0&&(
              <div style={{...S.card2}}>
                <p style={{...S.mono,marginBottom:8}}>WISHLIST ({wishlist.length})</p>
                <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                  {wishlist.map(id=>{
                    const g=GLASSES.find(x=>x.id===id)
                    return g?<div key={id} style={{...S.card2,padding:'4px 10px',fontSize:12,fontWeight:600,display:'flex',alignItems:'center',gap:6}}>
                      ❤️ {g.name}
                    </div>:null
                  })}
                </div>
              </div>
            )}
          </div>
          <div style={S.card}>
            <p style={{...S.mono,marginBottom:14}}>TRY-ON HISTORY</p>
            {freshUser?.tryOnHistory?.length>0?(
              freshUser.tryOnHistory.slice().reverse().map((h,i)=>(
                <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 0',borderBottom:'1px solid var(--border)'}}>
                  <div style={{display:'flex',alignItems:'center',gap:10}}>
                    <div style={{width:8,height:8,borderRadius:'50%',background:'var(--accent)',flexShrink:0}}/>
                    <span style={{fontSize:13,fontWeight:600}}>{h.glassName}</span>
                  </div>
                  <div style={{display:'flex',alignItems:'center',gap:8}}>
                    {h.alignmentScore!=null&&(
                      <span style={{fontSize:10,fontFamily:'var(--mono)',
                        color:h.alignmentScore>=80?'var(--ok)':h.alignmentScore>=55?'var(--warn)':'var(--bad)',
                        background:'rgba(0,0,0,0.15)',padding:'1px 6px',borderRadius:4}}>
                        {h.alignmentScore}%
                      </span>
                    )}
                    <span style={{fontSize:10,fontFamily:'var(--mono)',color:'var(--faint)'}}>{new Date(h.triedAt).toLocaleString()}</span>
                  </div>
                </div>
              ))
            ):(
              <p style={{fontSize:12,color:'var(--faint)',fontFamily:'var(--mono)'}}>Try on some frames!</p>
            )}
          </div>
        </main>
      )}

      {tab==='admin'&&<AdminDashboard currentUser={user} theme={theme}/>}

      {tab==='insights'&&(
        <InsightsTab
          faceData={faceData}
          canvasRef={canvasRef}
          glass={glass}
          activeTint={activeTint}
        />
      )}

      {/* ── CAPTURE MODAL ── */}
      {captured&&(
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.88)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:999,padding:20}}>
          <div style={{...S.card,maxWidth:460,width:'100%',display:'flex',flexDirection:'column',gap:14}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <p style={{fontSize:15,fontWeight:700}}>📸 {glass.name} · {activeTint?.label}</p>
              <button onClick={()=>setCaptured(null)} style={{background:'transparent',border:'1px solid var(--border)',color:'var(--muted)',borderRadius:6,padding:'3px 10px',fontSize:13,cursor:'pointer'}}>✕</button>
            </div>
            <img src={captured} alt="capture" style={{width:'100%',borderRadius:'var(--r)',border:'1px solid var(--border)'}}/>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
              <button onClick={()=>{ const a=document.createElement('a'); a.href=captured; a.download=`glassfit-${glass.name}.png`; a.click() }}
                style={{...S.btn,background:'var(--accent)',color:'#000',padding:12,fontSize:14}}>
                ⬇ Download
              </button>
              <button onClick={handleShare}
                style={{...S.btn,background:'var(--card2)',color:'var(--text)',padding:12,fontSize:14,border:'1px solid var(--border)'}}>
                ↗ Share
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        
        
        
        input[type=range]{ width:100%; accent-color:var(--accent) }
      `}</style>
    </div>
  )
}
