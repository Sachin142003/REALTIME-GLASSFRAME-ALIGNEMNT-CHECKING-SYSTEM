// ─── GlassFit PRO — Frame catalog ───────────────────────────────────────────

export const LENS_TINTS = [
  { id:'clear',  label:'Clear',  color:[1,1,1],           opacity:0.10 },
  { id:'smoke',  label:'Smoke',  color:[0.05,0.05,0.05],  opacity:0.55 },
  { id:'brown',  label:'Brown',  color:[0.35,0.18,0.05],  opacity:0.50 },
  { id:'blue',   label:'Blue',   color:[0.05,0.18,0.5],   opacity:0.45 },
  { id:'green',  label:'Green',  color:[0.05,0.38,0.15],  opacity:0.45 },
  { id:'rose',   label:'Rose',   color:[0.65,0.15,0.25],  opacity:0.40 },
  { id:'amber',  label:'Amber',  color:[0.75,0.45,0.05],  opacity:0.45 },
  { id:'mirror', label:'Mirror', color:[0.85,0.88,0.92],  opacity:0.60 },
]

export const FRAME_MATERIALS = [
  { id:'acetate',  label:'Acetate',  roughness:0.55, metalness:0.05 },
  { id:'metal',    label:'Metal',    roughness:0.25, metalness:0.85 },
  { id:'titanium', label:'Titanium', roughness:0.35, metalness:0.75 },
  { id:'matte',    label:'Matte',    roughness:0.90, metalness:0.02 },
]

// ALL frames use real PNG images (bg-removed, transparent background)
// eyeAnchor = fraction from TOP of image where eye-centre sits → aligns to pupil landmarks
// scale     = frame width as multiple of measured IPD (inter-pupillary distance in pixels)
//
// Source images (bg removed):
//   mens_sunglass.png      ← Browse_through_latest_mens_sunglasses (white bg removed)
//   classic_frame.png      ← pngwing_com__1_ wayfarer silhouette  (black bg flood-fill)
//   aviator_frame.png      ← aviator_black browline frame          (black bg flood-fill)
//   metal_round_frame.png  ← Pngtree metal round frames            (black bg flood-fill)
//   sport_frame.png        ← sport_black wrap-around               (white bg removed)
//   hexsq_frame.png        ← Pngtree hexagon/square metal frame    (black bg flood-fill)
export const GLASSES = [
  {
    id:'wayfarer',  name:'Wayfarer',  brand:'Classic Black',  price:'₹2,499',
    category:'Classic', suits:['oval','heart','diamond'],
    color:'#111111', color2:'#333333', sw:'thick',
    img:'/glasses/mens_sunglass.png',     eyeAnchor:0.48, scale:2.55, offsetY:0.0,
  },
  {
    id:'browline',  name:'Browline',  brand:'Silver & Black', price:'₹3,499',
    category:'Classic', suits:['oval','round','square'],
    color:'#222222', color2:'#aaaaaa', sw:'thick',
    img:'/glasses/aviator_frame.png',     eyeAnchor:0.46, scale:2.60, offsetY:0.0,
  },
  {
    id:'aviator',   name:'Aviator',   brand:'Gold Frame',     price:'₹3,199',
    category:'Classic', suits:['oval','round','square'],
    color:'#b8860b', color2:'#d4a017', sw:'thin',
    img:'/glasses/classic_frame.png',     eyeAnchor:0.44, scale:2.55, offsetY:0.0,
  },
  {
    id:'round',     name:'Round',     brand:'Tortoise Shell', price:'₹1,899',
    category:'Retro',   suits:['square','heart','diamond'],
    color:'#555555', color2:'#888888', sw:'thin',
    img:'/glasses/metal_round_frame.png', eyeAnchor:0.50, scale:2.55, offsetY:0.0,
  },
  {
    id:'cateye',    name:'Cat-Eye',   brand:'Vogue Style',    price:'₹2,799',
    category:'Fashion', suits:['round','oval','square'],
    color:'#111111', color2:'#333333', sw:'thick',
    img:'/glasses/sport_frame.png',       eyeAnchor:0.42, scale:2.60, offsetY:0.0,
  },
  {
    id:'rectangle', name:'Rectangle', brand:'Urban Edge',     price:'₹2,099',
    category:'Modern',  suits:['oval','round','heart'],
    color:'#111111', color2:'#222222', sw:'medium',
    img:'/glasses/hexsq_frame.png',       eyeAnchor:0.52, scale:2.55, offsetY:0.0,
  },
  {
    id:'oversized', name:'Oversized', brand:'Luxe',           price:'₹3,499',
    category:'Fashion', suits:['oval','diamond','heart'],
    color:'#111111', color2:'#333333', sw:'thick',
    img:'/glasses/mens_sunglass.png',     eyeAnchor:0.48, scale:2.72, offsetY:0.0,
  },
  {
    id:'hexagon',   name:'Hexagon',   brand:'Futura',         price:'₹2,899',
    category:'Modern',  suits:['oval','round','heart'],
    color:'#555555', color2:'#888888', sw:'thin',
    img:'/glasses/metal_round_frame.png', eyeAnchor:0.50, scale:2.62, offsetY:0.0,
  },
]

export const FACE_SHAPES = {
  oval:    { icon:'◯', label:'Oval',    desc:'Balanced proportions — most frames suit you.' },
  round:   { icon:'●', label:'Round',   desc:'Angular frames add definition to soft curves.' },
  square:  { icon:'■', label:'Square',  desc:'Round frames soften your strong jaw and forehead.' },
  heart:   { icon:'♥', label:'Heart',   desc:'Round or oval frames balance your wide forehead.' },
  diamond: { icon:'◆', label:'Diamond', desc:'Cat-eye and oval frames complement your cheekbones.' },
}

export const ALIGN_CHECKS = {
  centered:    { label:'Face Centered',     w:0.25 },
  distance:    { label:'Distance OK',       w:0.25 },
  levelEyes:   { label:'Eyes Level',        w:0.20 },
  lighting:    { label:'Lighting OK',       w:0.15 },
  faceVisible: { label:'Full Face Visible', w:0.15 },
}

export function classifyFace(fw, fh, jaw, brow) {
  const e = fh / fw
  if (jaw > 0.88 && brow > 0.88) return e > 1.3 ? 'oval' : 'square'
  if (brow > jaw + 0.12) return 'heart'
  if (jaw < 0.78 && brow < 0.84) return 'diamond'
  if (e < 1.1 && jaw > 0.82) return 'round'
  return 'oval'
}

export function scoreAlign(lm) {
  if (!lm || !lm.length) return null
  const p = i => lm[i]
  const lc=p(234), rc=p(454), chin=p(152), fore=p(10), le=p(33), re=p(263)
  const cx = (lc.x + rc.x) / 2
  const fw = Math.abs(rc.x - lc.x)
  const centered    = 1 - Math.min(Math.abs(cx - 0.5) * 4, 1)
  const distance    = fw > 0.35 && fw < 0.75 ? 1 - Math.abs(fw - 0.55) * 3 : 0.2
  const tilt        = Math.abs(re.y - le.y) / (Math.abs(re.x - le.x) + 0.001)
  const levelEyes   = Math.max(0, 1 - tilt * 6)
  const faceVisible = fore.y > 0.04 && chin.y < 0.96 ? 1 : 0.3
  const lighting    = Math.min(Math.abs(chin.y - fore.y) * 3, 1)
  const checks      = { centered, distance, levelEyes, faceVisible, lighting }
  const score       = Object.entries(ALIGN_CHECKS).reduce((a,[k,{w}]) => a + (checks[k]||0)*w, 0)
  return { checks, score: Math.round(score * 100) }
}

export const QUIZ_QUESTIONS = [
  {
    id:'lifestyle', q:'What best describes your style?',
    options:[
      { label:'Professional & Classic', value:'classic' },
      { label:'Fashion Forward',        value:'fashion' },
      { label:'Casual & Relaxed',       value:'casual'  },
      { label:'Minimalist',             value:'minimal' },
    ]
  },
  {
    id:'priority', q:'What matters most to you in glasses?',
    options:[
      { label:'Lightweight comfort', value:'comfort'  },
      { label:'Bold statement',      value:'bold'     },
      { label:'Timeless look',       value:'timeless' },
      { label:'Unique design',       value:'unique'   },
    ]
  },
  {
    id:'occasion', q:'Mainly for which occasion?',
    options:[
      { label:'Daily wear',        value:'daily'   },
      { label:'Work / Office',     value:'work'    },
      { label:'Outdoors / Sports', value:'outdoor' },
      { label:'Special occasions', value:'special' },
    ]
  },
]

export function quizRecommend(answers, faceShape) {
  const scores = {}
  GLASSES.forEach(g => { scores[g.id] = 0 })
  GLASSES.forEach(g => { if (g.suits.includes(faceShape)) scores[g.id] += 3 })
  const { lifestyle, priority, occasion } = answers
  if (lifestyle === 'classic') { scores.wayfarer+=3; scores.aviator+=3;   scores.rectangle+=2 }
  if (lifestyle === 'fashion') { scores.cateye+=3;   scores.oversized+=3; scores.hexagon+=2   }
  if (lifestyle === 'casual')  { scores.round+=3;    scores.wayfarer+=2;  scores.oversized+=2 }
  if (lifestyle === 'minimal') { scores.rectangle+=4; scores.aviator+=2 }
  if (priority === 'comfort')  { scores.aviator+=2;  scores.rectangle+=2 }
  if (priority === 'bold')     { scores.oversized+=3; scores.cateye+=3;   scores.hexagon+=2   }
  if (priority === 'timeless') { scores.wayfarer+=3; scores.aviator+=3;   scores.round+=2     }
  if (priority === 'unique')   { scores.hexagon+=4;  scores.cateye+=3 }
  if (occasion === 'daily')    { scores.round+=2;    scores.rectangle+=2; scores.wayfarer+=2  }
  if (occasion === 'work')     { scores.rectangle+=3; scores.aviator+=2   }
  if (occasion === 'outdoor')  { scores.aviator+=3;  scores.oversized+=2; scores.wayfarer+=2  }
  if (occasion === 'special')  { scores.cateye+=3;   scores.hexagon+=3;   scores.oversized+=2 }
  return Object.entries(scores).sort((a,b) => b[1]-a[1]).slice(0,3).map(([id]) => id)
}
