import { useRef, useState, useCallback, useEffect } from 'react'
import { classifyFace, scoreAlign, GLASSES } from '../data/glasses'

const FM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh'

// ─── Colour helpers ───────────────────────────────────────────────────────────
function hexToRgb(hex) {
  return {
    r: parseInt(hex.slice(1,3),16),
    g: parseInt(hex.slice(3,5),16),
    b: parseInt(hex.slice(5,7),16),
  }
}
function lighten(hex,amt){ const{r,g,b}=hexToRgb(hex); return `rgb(${Math.min(255,r+amt)},${Math.min(255,g+amt)},${Math.min(255,b+amt)})` }
function darken(hex,amt){  const{r,g,b}=hexToRgb(hex); return `rgb(${Math.max(0,r-amt)},${Math.max(0,g-amt)},${Math.max(0,b-amt)})` }

// ─── Lens path ────────────────────────────────────────────────────────────────
function buildLensPath(ctx,shape,cx,cy,W,H,rx){
  ctx.beginPath()
  if(shape==='circle'){ ctx.arc(cx,cy,Math.min(W,H)/2,0,Math.PI*2) }
  else if(shape==='oval'){ ctx.ellipse(cx,cy,W/2,H/2,0,0,Math.PI*2) }
  else if(shape==='hexagon'){ for(let i=0;i<6;i++){const a=(i/6)*Math.PI*2-Math.PI/6,x=cx+Math.cos(a)*W/2,y=cy+Math.sin(a)*H/2;i===0?ctx.moveTo(x,y):ctx.lineTo(x,y)} ctx.closePath() }
  else if(shape==='cateye'){ ctx.moveTo(cx-W/2,cy+H*.1);ctx.bezierCurveTo(cx-W/2,cy-H*.38,cx-W*.05,cy-H*.52,cx+W*.42,cy-H*.52);ctx.lineTo(cx+W/2,cy-H*.48);ctx.bezierCurveTo(cx+W*.55,cy-H*.1,cx+W*.52,cy+H*.42,cx+W*.1,cy+H*.52);ctx.bezierCurveTo(cx-W*.15,cy+H*.52,cx-W/2,cy+H*.42,cx-W/2,cy+H*.1);ctx.closePath() }
  else if(shape==='teardrop'){ ctx.moveTo(cx,cy-H*.5);ctx.bezierCurveTo(cx+W*.52,cy-H*.5,cx+W*.52,cy+H*.1,cx+W*.45,cy+H*.32);ctx.bezierCurveTo(cx+W*.35,cy+H*.52,cx+W*.12,cy+H*.52,cx,cy+H*.52);ctx.bezierCurveTo(cx-W*.12,cy+H*.52,cx-W*.35,cy+H*.52,cx-W*.45,cy+H*.32);ctx.bezierCurveTo(cx-W*.52,cy+H*.1,cx-W*.52,cy-H*.5,cx,cy-H*.5);ctx.closePath() }
  else { const r=Math.min(rx,W*.35,H*.45); ctx.roundRect(cx-W/2,cy-H/2,W,H,r) }
}

// ─── Lens glass fill ─────────────────────────────────────────────────────────
function drawLens(ctx,shape,cx,cy,W,H,rx,tint){
  ctx.save(); buildLensPath(ctx,shape,cx,cy,W,H,rx); ctx.clip()
  const[tr,tg,tb]=tint.color
  const gg=ctx.createLinearGradient(cx-W/2,cy-H/2,cx+W/2,cy+H/2)
  gg.addColorStop(0,`rgba(${Math.round(tr*255+30)},${Math.round(tg*255+30)},${Math.round(tb*255+40)},${tint.opacity*.55})`)
  gg.addColorStop(.5,`rgba(${Math.round(tr*255)},${Math.round(tg*255)},${Math.round(tb*255)},${tint.opacity})`)
  gg.addColorStop(1,`rgba(${Math.round(tr*255-15)},${Math.round(tg*255-15)},${Math.round(tb*255-10)},${tint.opacity*.85})`)
  ctx.fillStyle=gg; ctx.fill()
  const hg=ctx.createLinearGradient(cx-W*.35,cy-H*.42,cx+W*.05,cy+H*.05)
  hg.addColorStop(0,'rgba(255,255,255,0.38)'); hg.addColorStop(.35,'rgba(255,255,255,0.18)')
  hg.addColorStop(.7,'rgba(255,255,255,0.05)'); hg.addColorStop(1,'rgba(255,255,255,0.00)')
  ctx.fillStyle=hg; ctx.beginPath(); ctx.moveTo(cx-W*.5,cy-H*.5); ctx.lineTo(cx+W*.25,cy-H*.5); ctx.lineTo(cx-W*.1,cy+H*.15); ctx.lineTo(cx-W*.5,cy+H*.15); ctx.closePath(); ctx.fill()
  if(tint.id==='mirror'){ const mg=ctx.createLinearGradient(cx-W/2,cy-H/2,cx+W/2,cy+H/2); mg.addColorStop(0,'rgba(220,235,245,0.45)'); mg.addColorStop(.3,'rgba(180,200,215,0.30)'); mg.addColorStop(.6,'rgba(200,215,230,0.20)'); mg.addColorStop(1,'rgba(160,185,205,0.35)'); ctx.fillStyle=mg; ctx.fill() }
  const bg=ctx.createLinearGradient(cx,cy+H*.1,cx,cy+H*.5); bg.addColorStop(0,'rgba(0,0,0,0.00)'); bg.addColorStop(1,'rgba(0,0,0,0.18)'); ctx.fillStyle=bg; ctx.fill()
  ctx.restore()
}

function drawFrameBorder(ctx,shape,cx,cy,W,H,rx,fc,fw,isMetal){
  ctx.save(); ctx.shadowColor='rgba(0,0,0,0.45)'; ctx.shadowBlur=fw*2.5; ctx.shadowOffsetY=fw*.8
  buildLensPath(ctx,shape,cx,cy,W,H,rx)
  const g=ctx.createLinearGradient(cx,cy-H/2-fw,cx,cy+H/2+fw)
  if(isMetal){ g.addColorStop(0,lighten(fc,90)); g.addColorStop(.15,lighten(fc,50)); g.addColorStop(.4,fc); g.addColorStop(.65,darken(fc,40)); g.addColorStop(.85,lighten(fc,20)); g.addColorStop(1,darken(fc,20)) }
  else { g.addColorStop(0,lighten(fc,55)); g.addColorStop(.3,lighten(fc,20)); g.addColorStop(.7,fc); g.addColorStop(1,darken(fc,45)) }
  ctx.strokeStyle=g; ctx.lineWidth=fw; ctx.stroke(); ctx.shadowColor='transparent'; ctx.shadowBlur=0; ctx.shadowOffsetY=0; ctx.restore()
}

function drawBridge(ctx,shape,lx,rx,cy,lensH,fc,fw,isMetal,isDouble){
  const bY=cy+lensH*.04,gap=rx-lx,bw=fw*.85; ctx.save(); ctx.shadowColor='rgba(0,0,0,0.35)'; ctx.shadowBlur=3; ctx.shadowOffsetY=2
  const dl=(yOff)=>{ const bg=ctx.createLinearGradient(lx,bY+yOff,rx,bY+yOff); if(isMetal){bg.addColorStop(0,lighten(fc,70));bg.addColorStop(.35,fc);bg.addColorStop(.65,darken(fc,30));bg.addColorStop(1,lighten(fc,40))}else{bg.addColorStop(0,lighten(fc,30));bg.addColorStop(.5,fc);bg.addColorStop(1,darken(fc,25))}; ctx.strokeStyle=bg; ctx.lineWidth=bw; if(shape==='aviator'||shape==='teardrop'){ctx.beginPath();ctx.moveTo(lx,bY+yOff);ctx.lineTo(rx,bY+yOff);ctx.stroke()}else{ctx.beginPath();ctx.moveTo(lx+gap*.08,bY+yOff-bw*.5);ctx.quadraticCurveTo((lx+rx)/2,bY+yOff-lensH*.15,rx-gap*.08,bY+yOff-bw*.5);ctx.stroke()} }
  dl(0); if(isDouble)dl(bw*1.8); ctx.shadowColor='transparent'; ctx.shadowBlur=0; ctx.shadowOffsetY=0; ctx.restore()
}

function drawTemple(ctx,x,y,dir,dist,fc,fw,isMetal){
  const len=dist*.7,tw=fw*.85,eY=y+dist*.05; ctx.save(); ctx.shadowColor='rgba(0,0,0,0.35)'; ctx.shadowBlur=3; ctx.shadowOffsetY=1
  const tx1=x,tx2=x+dir*len*.72,tx3=x+dir*len; const tg=ctx.createLinearGradient(tx1,y,tx2,y)
  if(isMetal){tg.addColorStop(0,lighten(fc,80));tg.addColorStop(.2,fc);tg.addColorStop(.6,darken(fc,35));tg.addColorStop(1,lighten(fc,15))}else{tg.addColorStop(0,lighten(fc,30));tg.addColorStop(.5,fc);tg.addColorStop(1,darken(fc,50))}
  ctx.strokeStyle=tg; ctx.lineWidth=tw; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(tx1,y); ctx.lineTo(tx2,y+(eY-y)*.5); ctx.stroke(); ctx.lineWidth=tw*.65; ctx.beginPath(); ctx.moveTo(tx2,y+(eY-y)*.5); ctx.lineTo(tx3,eY); ctx.stroke(); ctx.shadowColor='transparent'; ctx.shadowBlur=0; ctx.shadowOffsetY=0; ctx.restore()
}

function drawNosePads(ctx,lx,rx,cy,fc,fw,isMetal){
  if(!isMetal)return; const pW=fw*1.4,pH=fw*2.2,pXL=lx+(rx-lx)*.08,pXR=rx-(rx-lx)*.08,pY=cy+pH*.3
  ctx.save(); ctx.shadowColor='rgba(0,0,0,0.3)'; ctx.shadowBlur=2
  ;[[-1,pXL],[1,pXR]].forEach(([d,px])=>{ const pg=ctx.createLinearGradient(px,pY-pH/2,px+pW*d,pY+pH/2); pg.addColorStop(0,lighten(fc,60)); pg.addColorStop(.5,fc); pg.addColorStop(1,darken(fc,20)); ctx.fillStyle=pg; ctx.beginPath(); ctx.ellipse(px+pW*.3*d,pY,pW*.55,pH*.5,d*.35,0,Math.PI*2); ctx.fill(); ctx.strokeStyle=lighten(fc,40); ctx.lineWidth=fw*.35; ctx.beginPath(); ctx.moveTo((lx+rx)/2+d*(rx-lx)*.04,pY-pH*1.2); ctx.lineTo(px+pW*.1*d,pY-pH*.3); ctx.stroke() })
  ctx.shadowColor='transparent'; ctx.shadowBlur=0; ctx.restore()
}

const FRAME_CONFIGS={
  wayfarer: {shape:'rect',    lensW:1.05,lensH:.64,lensRx:.12,thick:.072},
  browline: {shape:'rect',    lensW:1.05,lensH:.70,lensRx:.10,thick:.068},
  aviator:  {shape:'teardrop',lensW:1.02,lensH:.92,lensRx:0,  thick:.030},
  round:    {shape:'circle',  lensW:.88, lensH:.88,lensRx:.5, thick:.050},
  cateye:   {shape:'cateye',  lensW:1.05,lensH:.72,lensRx:0,  thick:.060},
  rectangle:{shape:'rect',    lensW:1.05,lensH:.52,lensRx:.06,thick:.035},
  oversized:{shape:'rect',    lensW:1.28,lensH:.82,lensRx:.14,thick:.080},
  hexagon:  {shape:'hexagon', lensW:.90, lensH:.82,lensRx:0,  thick:.052},
}

function drawRealisticGlasses(ctx,cx,cy,ang,dist,glass,tint,mat,color,adj){
  const cfg=FRAME_CONFIGS[glass.id]||FRAME_CONFIGS.wayfarer
  const fc=color||glass.color, isMetal=mat?.id==='metal'||mat?.id==='titanium'
  const sm=adj?.scale??1, oY=adj?.offsetY??0, oX=adj?.offsetX??0
  const bs=dist*(glass.scale||2.4)/2.4*sm
  const lW=cfg.lensW*bs, lH=cfg.lensH*bs, fw=cfg.thick*bs*(isMetal?.7:1), rx=cfg.lensRx*lW
  ctx.save(); ctx.translate(cx+oX,cy+dist*(glass.offsetY||0)+oY); ctx.rotate(ang)
  const sep=dist, lcx=-sep/2, rcx=sep/2, lcy=0
  drawTemple(ctx,lcx-lW/2,lcy+lH*.06,-1,dist,fc,fw,isMetal)
  drawTemple(ctx,rcx+lW/2,lcy+lH*.06, 1,dist,fc,fw,isMetal)
  drawLens(ctx,cfg.shape,lcx,lcy,lW,lH,rx,tint)
  drawLens(ctx,cfg.shape,rcx,lcy,lW,lH,rx,tint)
  drawFrameBorder(ctx,cfg.shape,lcx,lcy,lW,lH,rx,fc,fw,isMetal)
  drawFrameBorder(ctx,cfg.shape,rcx,lcy,lW,lH,rx,fc,fw,isMetal)
  drawBridge(ctx,cfg.shape,lcx+lW/2,rcx-lW/2,lcy,lH,fc,fw,isMetal,glass.id==='aviator')
  drawNosePads(ctx,lcx+lW/2,rcx-lW/2,lcy,fc,fw,isMetal)
  ctx.restore()
}

function drawGuides(ctx,W,H){
  const m=22,l=20; ctx.strokeStyle='rgba(0,229,200,0.5)'; ctx.lineWidth=2; ctx.lineCap='square'
  ;[[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]].forEach(([x,y,sx,sy])=>{ ctx.beginPath(); ctx.moveTo(x+sx*l,y); ctx.lineTo(x,y); ctx.lineTo(x,y+sy*l); ctx.stroke() })
  ctx.strokeStyle='rgba(0,229,200,0.12)'; ctx.lineWidth=.8; ctx.setLineDash([4,7])
  ctx.beginPath(); ctx.moveTo(W/2,m); ctx.lineTo(W/2,H-m); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(m,H/2); ctx.lineTo(W-m,H/2); ctx.stroke()
  ctx.setLineDash([])
}

// ─── PNG image cache ──────────────────────────────────────────────────────────
const imgCache={}
function getCachedImg(src){ if(!imgCache[src]){const i=new Image();i.src=src;imgCache[src]=i} return imgCache[src] }
if(typeof window!=='undefined'){
  GLASSES.filter(g=>g.img).forEach(g=>{
    getCachedImg(g.img)
    getCachedImg(g.img.replace('.png','_lensmask.png'))
  })
}

// ─── PNG glasses overlay ──────────────────────────────────────────────────────
// Each frame PNG has a paired _lensmask.png: pure white where lens holes are,
// fully transparent everywhere else (exterior + frame outline).
// Tint is applied by: draw tint → destination-in with lens mask → composite over frame.
// This perfectly confines tint to only the actual lens interior.
function drawPngGlasses(ctx,cx,cy,ang,dist,glass,adj,color,tint,mat){
  const img=getCachedImg(glass.img)
  if(!img.complete||img.naturalWidth===0) return

  // Load the paired lens mask (same filename with _lensmask suffix)
  const maskSrc=glass.img.replace('.png','_lensmask.png')
  const maskImg=getCachedImg(maskSrc)

  const sm=adj?.scale??1, oY=adj?.offsetY??0, oX=adj?.offsetX??0
  const fW=dist*(glass.scale||2.4)*sm, aspect=img.naturalHeight/img.naturalWidth
  const fH=fW*aspect, ea=glass.eyeAnchor||0.31
  ctx.save(); ctx.translate(cx+oX,cy+dist*(glass.offsetY||0)+oY); ctx.rotate(ang)
  const tw=Math.max(1,Math.ceil(fW)), th=Math.max(1,Math.ceil(fH))

  // ── Frame canvas: dark outline with transparent lens holes ──
  const fc=document.createElement('canvas'); fc.width=tw; fc.height=th
  const fCtx=fc.getContext('2d'); fCtx.drawImage(img,0,0,tw,th)

  // Optional frame colour tint on outline only
  if(color){
    fCtx.globalCompositeOperation='source-atop'
    fCtx.globalAlpha=.5; fCtx.fillStyle=color; fCtx.fillRect(0,0,tw,th)
    fCtx.globalAlpha=1; fCtx.globalCompositeOperation='source-over'
  }
  // Metal sheen on outline
  if(mat?.id==='metal'||mat?.id==='titanium'){
    fCtx.globalCompositeOperation='source-atop'; fCtx.globalAlpha=.18
    const sh=fCtx.createLinearGradient(0,0,tw,th)
    sh.addColorStop(0,'rgba(255,255,255,0.8)'); sh.addColorStop(.4,'rgba(200,215,230,0.5)')
    sh.addColorStop(.7,'rgba(160,185,200,0.3)'); sh.addColorStop(1,'rgba(220,235,245,0.5)')
    fCtx.fillStyle=sh; fCtx.fillRect(0,0,tw,th)
    fCtx.globalAlpha=1; fCtx.globalCompositeOperation='source-over'
  }

  // ── Tint: use lens mask PNG to confine tint to lens interior only ──
  if(tint&&tint.id!=='clear'&&maskImg.complete&&maskImg.naturalWidth>0){
    const[tr,tg,tb]=tint.color

    // Tint canvas: fill gradient colour
    const tc=document.createElement('canvas'); tc.width=tw; tc.height=th
    const tCtx=tc.getContext('2d')
    const g=tCtx.createLinearGradient(0,0,0,th)
    g.addColorStop(0,  `rgba(${Math.min(255,Math.round(tr*255+30))},${Math.min(255,Math.round(tg*255+30))},${Math.min(255,Math.round(tb*255+40))},${(tint.opacity*.75).toFixed(2)})`)
    g.addColorStop(.5, `rgba(${Math.round(tr*255)},${Math.round(tg*255)},${Math.round(tb*255)},${(tint.opacity*.85).toFixed(2)})`)
    g.addColorStop(1,  `rgba(${Math.max(0,Math.round(tr*255-20))},${Math.max(0,Math.round(tg*255-20))},${Math.max(0,Math.round(tb*255-10))},${(tint.opacity*.70).toFixed(2)})`)
    tCtx.fillStyle=g; tCtx.fillRect(0,0,tw,th)

    // Mask tint to lens holes using the pre-baked lens mask PNG
    // destination-in: keeps tint only where mask is opaque (= lens holes)
    tCtx.globalCompositeOperation='destination-in'
    tCtx.drawImage(maskImg,0,0,tw,th)
    tCtx.globalCompositeOperation='source-over'

    // Composite: tint first, frame outline on top
    const cc=document.createElement('canvas'); cc.width=tw; cc.height=th
    const cCtx=cc.getContext('2d')
    cCtx.drawImage(tc,0,0)   // tint in lens holes
    cCtx.drawImage(fc,0,0)   // frame outline on top
    ctx.drawImage(cc,-fW/2,-fH*ea,fW,fH)
  } else {
    // No tint or mask not loaded yet — just draw frame
    ctx.drawImage(fc,-fW/2,-fH*ea,fW,fH)
  }
  ctx.restore()
}

// ─── Wait for FaceMesh script only ───────────────────────────────────────────
function waitForFaceMesh(ms=10000){
  return new Promise((res,rej)=>{
    const t0=Date.now(), check=()=>{ if(window.FaceMesh)return res(); if(Date.now()-t0>ms)return rej(new Error('FaceMesh failed to load — check internet and refresh')); setTimeout(check,150) }; check()
  })
}

// ─── useCamera ───────────────────────────────────────────────────────────────
export function useCamera({onFaceData,onAlignment,activeGlass,activeMaterial,activeTint,frameColor,adjustments,compareGlass}){
  const videoRef   = useRef(null)
  const canvasRef  = useRef(null)
  const fmRef      = useRef(null)
  const streamRef  = useRef(null)
  const pumpRef    = useRef(false)

  // Stable refs — drawFrame never needs recreating
  const glassRef   = useRef(activeGlass)
  const matRef     = useRef(activeMaterial)
  const tintRef    = useRef(activeTint)
  const colorRef   = useRef(frameColor)
  const adjRef     = useRef(adjustments)
  const cmpRef     = useRef(compareGlass)
  const fdRef      = useRef(onFaceData)
  const alRef      = useRef(onAlignment)

  const[status,setStatus]=useState('idle')
  const[errMsg,setErrMsg]=useState('')

  useEffect(()=>{ glassRef.current=activeGlass  },[activeGlass])
  useEffect(()=>{ matRef.current=activeMaterial  },[activeMaterial])
  useEffect(()=>{ tintRef.current=activeTint    },[activeTint])
  useEffect(()=>{ colorRef.current=frameColor   },[frameColor])
  useEffect(()=>{ adjRef.current=adjustments    },[adjustments])
  useEffect(()=>{ cmpRef.current=compareGlass   },[compareGlass])
  useEffect(()=>{ fdRef.current=onFaceData      },[onFaceData])
  useEffect(()=>{ alRef.current=onAlignment     },[onAlignment])

  const drawFrame=useCallback((results)=>{
    const video=videoRef.current, canvas=canvasRef.current
    if(!canvas||!video) return
    const W=video.videoWidth>0?video.videoWidth:640, H=video.videoHeight>0?video.videoHeight:480
    if(canvas.width!==W) canvas.width=W
    if(canvas.height!==H) canvas.height=H
    const ctx=canvas.getContext('2d')
    ctx.clearRect(0,0,W,H)
    if(video.readyState>=2){ ctx.save(); ctx.translate(W,0); ctx.scale(-1,1); ctx.drawImage(video,0,0,W,H); ctx.restore() }
    drawGuides(ctx,W,H)
    if(!results?.multiFaceLandmarks?.length){ fdRef.current?.(null); alRef.current?.(null); return }
    const lm=results.multiFaceLandmarks[0], rp=i=>({x:lm[i].x*W,y:lm[i].y*H})
    const lc=rp(234),rc=rp(454),chin=rp(152),fore=rp(10),le=rp(33),re=rp(263),jl=rp(172),jr=rp(397),bl=rp(21),br=rp(251)
    const fw=Math.abs(rc.x-lc.x),fh=Math.abs(chin.y-fore.y),ipd=Math.abs(re.x-le.x)
    const jaw=Math.abs(jr.x-jl.x)/fw,brow=Math.abs(br.x-bl.x)/fw,shape=classifyFace(fw,fh,jaw,brow)
    fdRef.current?.({fw,fh,ipd,jawRatio:jaw,browRatio:brow,shape}); alRef.current?.(scoreAlign(lm))
    const mx=x=>W-x, leM={x:mx(le.x),y:le.y}, reM={x:mx(re.x),y:re.y}
    const dx=leM.x-reM.x,dy=leM.y-reM.y,ang=Math.atan2(dy,dx),dist=Math.sqrt(dx*dx+dy*dy)
    const cx=(leM.x+reM.x)/2,cy=(leM.y+reM.y)/2
    const glass=glassRef.current; if(!glass) return
    const tint=tintRef.current||{id:'clear',color:[1,1,1],opacity:0}
    const cmp=cmpRef.current
    const draw=(g,col)=>g.img?drawPngGlasses(ctx,cx,cy,ang,dist,g,adjRef.current,col,tint,matRef.current):drawRealisticGlasses(ctx,cx,cy,ang,dist,g,tint,matRef.current,col,adjRef.current)
    if(cmp){
      ctx.save(); ctx.beginPath(); ctx.rect(0,0,W/2,H); ctx.clip(); draw(glass,colorRef.current); ctx.restore()
      ctx.save(); ctx.beginPath(); ctx.rect(W/2,0,W/2,H); ctx.clip(); draw(cmp,null); ctx.restore()
      ctx.save(); ctx.strokeStyle='rgba(255,209,102,0.8)'; ctx.lineWidth=2; ctx.setLineDash([8,6]); ctx.beginPath(); ctx.moveTo(W/2,0); ctx.lineTo(W/2,H); ctx.stroke(); ctx.setLineDash([])
      ctx.fillStyle='rgba(0,0,0,0.6)'; ctx.fillRect(8,8,72,22); ctx.fillStyle='rgba(255,209,102,0.9)'; ctx.font='bold 11px monospace'; ctx.fillText(`A: ${glass.name}`,14,23)
      ctx.fillStyle='rgba(0,0,0,0.6)'; ctx.fillRect(W/2+8,8,86,22); ctx.fillStyle='rgba(255,209,102,0.9)'; ctx.fillText(`B: ${cmp.name}`,W/2+14,23); ctx.restore()
    } else { draw(glass,colorRef.current) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])

  const start=useCallback(async()=>{
    setStatus('loading'); setErrMsg('')
    try {
      // ── STEP 1: Wait for FaceMesh script tag to load ──────────────────────
      await waitForFaceMesh()

      // ── STEP 2: Get camera permission FIRST ──────────────────────────────
      // Must happen before FaceMesh.initialize() which can internally trigger
      // its own camera access attempt and cause a double-prompt or denial.
      const constraints=[
        {video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}},
        {video:{facingMode:'user'}},
        {video:{width:{ideal:640},height:{ideal:480}}},
        {video:true},
      ]
      let stream=null, lastErr=null
      for(const c of constraints){
        try{ stream=await navigator.mediaDevices.getUserMedia(c); break }
        catch(e){ lastErr=e }
      }
      if(!stream){
        const n=lastErr?.name||''
        if(n==='NotFoundError'||n==='DevicesNotFoundError')
          throw new Error('No camera found. Please connect a webcam and try again.')
        if(n==='NotAllowedError'||n==='PermissionDeniedError'||n==='SecurityError')
          throw new Error('Camera access denied. Please click the camera icon in your browser address bar, allow access, then click Retry.')
        if(n==='NotReadableError'||n==='TrackStartError')
          throw new Error('Camera is in use by another app. Please close it and try again.')
        throw new Error(lastErr?.message||'Could not access camera.')
      }
      streamRef.current=stream

      // ── STEP 3: Attach stream to hidden video element ─────────────────────
      const video=videoRef.current
      if(!video) throw new Error('Video element not ready — please refresh')
      video.srcObject=stream
      await video.play().catch(()=>{})

      // Wait for video to have data
      if(video.readyState<2){
        await new Promise((res,rej)=>{
          const t=setTimeout(()=>rej(new Error('Camera timed out — please refresh')),8000)
          video.addEventListener('loadeddata',()=>{clearTimeout(t);res()},{once:true})
          video.addEventListener('error',()=>{clearTimeout(t);rej(new Error('Video error'))},{once:true})
        })
      }

      // ── STEP 4: Initialize FaceMesh AFTER camera stream is already active ─
      const fm=new window.FaceMesh({locateFile:f=>`${FM_CDN}/${f}`})
      fm.setOptions({maxNumFaces:1,refineLandmarks:true,minDetectionConfidence:0.6,minTrackingConfidence:0.6})
      fm.onResults(drawFrame)
      await fm.initialize()
      fmRef.current=fm

      // ── STEP 5: rAF pump — feed frames to FaceMesh ───────────────────────
      pumpRef.current=true
      const pump=async()=>{
        if(!pumpRef.current) return
        const v=videoRef.current, mesh=fmRef.current
        if(mesh&&v&&!v.paused&&!v.ended&&v.readyState>=2){
          try{ await mesh.send({image:v}) }catch{}
        }
        if(pumpRef.current) requestAnimationFrame(pump)
      }
      requestAnimationFrame(pump)
      setStatus('running')
    } catch(e){
      // Clean up stream if we got one but failed later
      streamRef.current?.getTracks().forEach(t=>t.stop())
      streamRef.current=null
      if(videoRef.current) videoRef.current.srcObject=null
      setStatus('error'); setErrMsg(e.message||'Could not start camera')
    }
  },[drawFrame])

  const stop=useCallback(()=>{
    pumpRef.current=false
    streamRef.current?.getTracks().forEach(t=>t.stop())
    streamRef.current=null
    if(videoRef.current) videoRef.current.srcObject=null
    try{ fmRef.current?.close() }catch{}
    fmRef.current=null
    setStatus('idle')
  },[])

  useEffect(()=>()=>{
    pumpRef.current=false
    streamRef.current?.getTracks().forEach(t=>t.stop())
    try{ fmRef.current?.close() }catch{}
  },[])

  return{videoRef,canvasRef,status,errMsg,start,stop}
}
