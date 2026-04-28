import { useState, useEffect, useRef } from "react";

// ─── Firebase Storage ────────────────────────────────────────────────────────
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, deleteDoc, onSnapshot } from "firebase/firestore";

const firebaseConfig = {
  apiKey:            "AIzaSyDYUFPaUX7MlAGxh9XSDVzrHL84ewkGMdw",
  authDomain:        "smtsujay.firebaseapp.com",
  projectId:         "smtsujay",
  storageBucket:     "smtsujay.firebasestorage.app",
  messagingSenderId: "532191762518",
  appId:             "1:532191762518:web:ad2ee15e2c60a6fd6543f7",
};

const _app = initializeApp(firebaseConfig);
const _db  = getFirestore(_app);
const _ref = (k) => doc(_db, "sujay", k);

async function dbRead(k) {
  try {
    const { getDoc } = await import("firebase/firestore");
    const snap = await getDoc(_ref(k));
    return snap.exists() ? snap.data().payload : null;
  } catch(e) { console.error(e); return null; }
}
async function dbWrite(k, d) {
  try { await setDoc(_ref(k), { payload: d }); } catch(e) { console.error(e); }
}
async function dbClear(k) {
  try { await deleteDoc(_ref(k)); } catch(e) { console.error(e); }
}
function dbListen(k, cb) {
  return onSnapshot(_ref(k), snap => cb(snap.exists() ? snap.data().payload : null));
}

let _uid = Date.now();
const uid = () => String(++_uid);

// ─── Club Configs ─────────────────────────────────────────────────────────────
const CLUBS = {
  club1: {
    id:"club1", name:"၃ သိန်း", nameEn:"300K", totalSlots:20, totalRounds:20,
    amountPerSlot:300000, minIncrement:5000, daiRound:1, lastRound:20,
    accent:"#a78bfa", accentDark:"#7c3aed", accentGlow:"rgba(167,139,250,0.15)",
    basePrices:{1:0,2:380000,3:360000,4:340000,5:320000,6:300000,7:280000,8:260000,9:240000,10:220000,11:200000,12:180000,13:160000,14:140000,15:120000,16:100000,17:80000,18:60000,19:40000,20:0}
  },
  club2: {
    id:"club2", name:"၅ သိန်း", nameEn:"500K", totalSlots:25, totalRounds:25,
    amountPerSlot:500000, minIncrement:10000, daiRound:1, lastRound:25,
    accent:"#fbbf24", accentDark:"#d97706", accentGlow:"rgba(251,191,36,0.15)",
    basePrices:{1:0,2:820000,3:785000,4:750000,5:715000,6:680000,7:645000,8:610000,9:575000,10:540000,11:505000,12:470000,13:435000,14:400000,15:365000,16:330000,17:295000,18:260000,19:225000,20:190000,21:155000,22:120000,23:85000,24:50000,25:0}
  }
};

// ─── Math ─────────────────────────────────────────────────────────────────────
function calcRound(rn, cfg, winningBid) {
  const pp = cfg.amountPerSlot * cfg.totalSlots;
  const isDai = rn === cfg.daiRound;
  const isLast = rn === cfg.lastRound;
  if (isDai||isLast) return { isDai, isLast, winnerGets:pp, payPerSlot:cfg.amountPerSlot, saving:0 };
  if (!winningBid) return null;
  const winnerGets = pp - winningBid;
  const payPerSlot = Math.round(winnerGets / cfg.totalSlots);
  return { isDai:false, isLast:false, winnerGets, payPerSlot, saving:cfg.amountPerSlot-payPerSlot };
}

const mmk  = n => (n==null||isNaN(n))?"—":new Intl.NumberFormat("en-US").format(Math.round(n))+" ks";
const ini  = n => n.trim().split(/\s+/).map(w=>w[0]).join("").toUpperCase().slice(0,2);
const PAL  = ["#f43f5e","#f97316","#eab308","#22c55e","#06b6d4","#6366f1","#8b5cf6","#ec4899","#14b8a6","#f59e0b","#84cc16","#0ea5e9","#a855f7","#ef4444","#10b981","#3b82f6","#d946ef","#64748b","#be185d","#065f46","#1d4ed8","#7c3aed","#b45309","#047857","#dc2626"];
const mc   = i => PAL[i%PAL.length];
const tSlots = ms => ms.reduce((s,m)=>s+m.slots,0);

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [phase,      setPhase]      = useState("splash");   // splash | select | main | round
  const [activeClub, setActiveClub] = useState(null);
  const [dbs,        setDbs]        = useState({club1:null,club2:null});
  const [loading,    setLoading]    = useState(true);
  const [activeRn,   setActiveRn]   = useState(null);
  const [modal,      setModal]      = useState(null);
  const [toast,      setToast]      = useState(null);
  const saveRef = useRef({});

  useEffect(() => {
    setTimeout(() => setPhase("select"), 2200);
    let loaded = {club1:false, club2:false};
    const check = () => { if(loaded.club1 && loaded.club2) setLoading(false); };
    const u1 = dbListen("club1", d => { setDbs(p=>({...p,club1:d})); loaded.club1=true; check(); });
    const u2 = dbListen("club2", d => { setDbs(p=>({...p,club2:d})); loaded.club2=true; check(); });
    return () => { u1(); u2(); };
  }, []);

  // Firebase auto-save on every change
  const prevDbs = useRef({});
  useEffect(() => {
    Object.keys(dbs).forEach(k => {
      if (!dbs[k]) return;
      if (JSON.stringify(dbs[k]) === JSON.stringify(prevDbs.current[k])) return;
      prevDbs.current[k] = dbs[k];
      clearTimeout(saveRef.current[k]);
      saveRef.current[k] = setTimeout(() => dbWrite(k, dbs[k]), 500);
    });
  }, [dbs]);

  function notify(msg,ok=true){setToast({msg,ok});setTimeout(()=>setToast(null),2600);}
  function mutate(cid,fn){setDbs(p=>{const n=JSON.parse(JSON.stringify(p));fn(n[cid]);return n;});}

  async function resetClub(cid){
    await dbClear(cid);
    setDbs(p=>({...p,[cid]:null}));
    setPhase("select"); setActiveRn(null); notify("ပြန်စပြီ");
  }

  function finishSetup(cid,mems){
    const d={members:mems,rounds:[],payments:[]};
    setDbs(p=>({...p,[cid]:d}));
    dbWrite(cid,d);
    setPhase("main"); notify("ကလပ်ဖွင့်ပြီး 🎉");
  }

  function selectClub(cid){
    setActiveClub(cid);
    if (dbs[cid]) setPhase("main");
    else setPhase("setup");
  }

  const cfg = activeClub ? CLUBS[activeClub] : CLUBS.club1;
  const db  = activeClub ? dbs[activeClub] : null;
  const pp  = cfg.amountPerSlot * cfg.totalSlots;

  const members    = db?.members   || [];
  const rounds     = db?.rounds    || [];
  const payments   = db?.payments  || [];

  const memberById   = id  => members.find(m=>m.id===id);
  const roundByNum   = n   => rounds.find(r=>r.number===n);
  const slotsPaid    = (mid,rid) => payments.filter(p=>p.memberId===mid&&p.roundId===rid);
  const collRound    = rid => payments.filter(p=>p.roundId===rid).reduce((s,p)=>s+p.amount,0);
  const totalPaidBy  = mid => payments.filter(p=>p.memberId===mid).reduce((s,p)=>s+p.amount,0);
  const allPaid      = payments.reduce((s,p)=>s+p.amount,0);
  const openRound    = rounds.find(r=>!r.closed);
  const doneRounds   = rounds.filter(r=>r.closed).length;

  function openNewRound(n){
    if(openRound)return notify("ဦးစွာ ရှိပြီးသောအဝိုင်းပိတ်ပါ",false);
    mutate(activeClub,d=>d.rounds.push({id:uid(),number:n,winningBid:null,winnerId:null,closed:false}));
    notify("Round " + n + " ဖွင့်ပြီး!");
  }
  function setAuction(roundId,bid,winnerId){
    mutate(activeClub,d=>{const r=d.rounds.find(x=>x.id===roundId);if(r){r.winningBid=bid;r.winnerId=winnerId;}});
    notify("Auction သိမ်းပြီး!");
  }
  function closeRoundFn(roundId){
    mutate(activeClub,d=>{const r=d.rounds.find(x=>x.id===roundId);if(r)r.closed=true;});
    notify("အဝိုင်းပိတ်ပြီး ✓");
  }
  function recordPayment(memberId,roundId,slotIndex,amount,note){
    const val=parseFloat(amount);
    if(!val||val<=0)return notify("ငွေပမာဏမှားသည်",false);
    if(payments.find(p=>p.memberId===memberId&&p.roundId===roundId&&p.slotIndex===slotIndex))return notify("ဤ slot ငွေပေးပြီး",false);
    mutate(activeClub,d=>d.payments.push({id:uid(),memberId,roundId,slotIndex,amount:val,note:note||"",paidAt:new Date().toISOString()}));
    notify("မှတ်တမ်းသိမ်းပြီး ✓");
  }
  function deletePayment(id){mutate(activeClub,d=>{d.payments=d.payments.filter(p=>p.id!==id);});notify("ဖျက်ပြီး");}

  // PAID ALL — mark every unpaid slot in current round
  function paidAll(roundId, calc) {
    const unpaidMembers = members.filter(m => {
      const paid = slotsPaid(m.id, roundId);
      return paid.length < m.slots;
    });
    if (unpaidMembers.length === 0) return notify("အားလုံး ပေးပြီးပြီ",false);
    mutate(activeClub, d => {
      unpaidMembers.forEach(m => {
        const paidSlots = d.payments.filter(p=>p.memberId===m.id&&p.roundId===roundId).map(p=>p.slotIndex);
        [1,2].slice(0,m.slots).forEach(si => {
          if (!paidSlots.includes(si)) {
            d.payments.push({
              id:uid(), memberId:m.id, roundId, slotIndex:si,
              amount:calc.payPerSlot, note:"Paid All", paidAt:new Date().toISOString()
            });
          }
        });
      });
    });
    notify(unpaidMembers.length + " ဦး မှတ်တမ်းတင်ပြီး ✓");
  }

  // ── SPLASH ──
  if (phase==="splash") return (
    <div style={S.splash}>
      <style>{CSS}</style>
      <div className="splash-bg"/>
      <div style={S.splashContent}>
        <GemLogo size={72} accent="#a78bfa"/>
        <div className="splash-title">SUJAY</div>
        <div className="splash-sub">BY SHANE</div>
        <div className="splash-loader"><div className="splash-bar"/></div>
      </div>
    </div>
  );

  // ── CLUB SELECT ──
  if (phase==="select") return (
    <div style={S.wrap}>
      <style>{CSS}</style>
      <div className="mesh-bg"/>
      <div style={S.selectWrap}>
        <div style={S.topLogo}>
          <GemLogo size={36} accent="#a78bfa"/>
          <div>
            <div style={S.brandName}>SUJAY</div>
            <div style={S.brandSub}>BY SHANE</div>
          </div>
        </div>

        <div style={{marginBottom:32,textAlign:"center"}}>
          <div style={{fontSize:28,fontWeight:800,color:"#fff",letterSpacing:-0.5,lineHeight:1.2}}>Savings Club</div>
          <div style={{fontSize:13,color:"rgba(255,255,255,0.4)",marginTop:6,fontFamily:"'DM Mono',monospace"}}>ကလပ်ရွေးပါ</div>
        </div>

        <div style={{display:"flex",flexDirection:"column",gap:14,width:"100%"}}>
          {Object.values(CLUBS).map(c=>{
            const hasData = !!dbs[c.id];
            const d = dbs[c.id];
            const paidCount = d ? d.payments.reduce((s,p)=>s+p.amount,0) : 0;
            const doneR = d ? d.rounds.filter(r=>r.closed).length : 0;
            return (
              <button key={c.id} onClick={()=>selectClub(c.id)} className="club-card"
                style={{"--accent":c.accent,"--glow":c.accentGlow}}>
                <div style={{display:"flex",alignItems:"center",gap:14}}>
                  <div style={{width:52,height:52,borderRadius:16,background:`${c.accent}22`,border:`1.5px solid ${c.accent}44`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                    <GemLogo size={28} accent={c.accent}/>
                  </div>
                  <div style={{flex:1,minWidth:0,textAlign:"left"}}>
                    <div style={{fontSize:20,fontWeight:800,color:"#fff",letterSpacing:-0.3}}>{c.name} <span style={{fontSize:12,color:c.accent,fontFamily:"'DM Mono',monospace",fontWeight:400}}>{c.nameEn}</span></div>
                    <div style={{fontSize:11,color:"rgba(255,255,255,0.4)",fontFamily:"'DM Mono',monospace",marginTop:2}}>
                      {c.totalSlots} ကွက် · {c.totalRounds} အဝိုင်း · Prize Pool {mmk(c.amountPerSlot*c.totalSlots)}
                    </div>
                    {hasData && <div style={{fontSize:10,color:c.accent,fontFamily:"'DM Mono',monospace",marginTop:4}}>
                      ● {doneR}/{c.totalRounds} rounds · {mmk(paidCount)} collected
                    </div>}
                    {!hasData && <div style={{fontSize:10,color:"rgba(255,255,255,0.25)",fontFamily:"'DM Mono',monospace",marginTop:4}}>မဖွင့်ရသေး — Tap to set up</div>}
                  </div>
                  <div style={{color:c.accent,fontSize:18,flexShrink:0}}>→</div>
                </div>
              </button>
            );
          })}
        </div>

        <div style={{marginTop:28,fontSize:10,color:"rgba(255,255,255,0.15)",fontFamily:"'DM Mono',monospace",textAlign:"center"}}>
          SUJAY · Developed by Shane Min Thu · Claude AI
        </div>
      </div>
    </div>
  );

  // ── SETUP ──
  if (phase==="setup") return (
    <div style={S.wrap}>
      <style>{CSS}</style>
      <div className="mesh-bg"/>
      <TopBar cfg={cfg} onBack={()=>setPhase("select")} title="ကလပ်ဖွင့်မည်"/>
      <SetupWizard cfg={cfg} onFinish={mems=>finishSetup(activeClub,mems)}/>
    </div>
  );

  // ── ROUND DETAIL ──
  if (phase==="round" && activeRn) {
    const r       = roundByNum(activeRn);
    const isDai   = activeRn===cfg.daiRound;
    const isLast  = activeRn===cfg.lastRound;
    const isSpec  = isDai||isLast;
    const base    = cfg.basePrices[activeRn];
    const calc    = r?calcRound(activeRn,cfg,r.winningBid):null;
    const coll    = r?collRound(r.id):0;
    const winner  = r?.winnerId?memberById(r.winnerId):null;
    const perSlot = calc?calc.payPerSlot:null;
    const fullyN  = r?members.filter(m=>slotsPaid(m.id,r.id).length>=m.slots).length:0;
    const allFP   = r?members.every(m=>slotsPaid(m.id,r.id).length>=m.slots):false;
    const totExp  = calc?members.reduce((s,m)=>s+calc.payPerSlot*m.slots,0):0;
    const hasUnpaid = r && perSlot && !allFP;

    return (
      <div style={S.wrap}>
        <style>{CSS}</style>
        <div className="mesh-bg"/>
        <TopBar cfg={cfg} onBack={()=>{setPhase("main");setActiveRn(null);}}
          title={"Round " + activeRn + (isDai?" · ဒိုင်":isLast?" · နောက်ဆုံး":"")}
          right={hasUnpaid && !r?.closed ? (
            <button className="paid-all-btn" style={{"--accent":cfg.accent}}
              onClick={()=>setModal({type:"confirm",msg:"Round " + activeRn + " မှ ငွေမပေးရသေးသော " + (members.length-fullyN) + " ဦး အားလုံး " + mmk(perSlot) + " စီ မှတ်တမ်းတင်မလား?",onOk:()=>paidAll(r.id,calc)})}>
              ✓ Paid All
            </button>
          ) : null}
        />

        <div className="page">
          {/* Round summary */}
          <div className="round-hero" style={{"--accent":cfg.accent}}>
            <div style={{fontSize:10,color:cfg.accent,fontFamily:"'DM Mono',monospace",letterSpacing:2,textTransform:"uppercase",marginBottom:6}}>
              {isDai?"ဒိုင် Round":isLast?"နောက်ဆုံး Round":"Round " + activeRn + " · ကြမ်း " + mmk(base)}
            </div>
            <div style={{fontSize:38,fontWeight:800,color:"#fff",fontStyle:"italic",letterSpacing:-1}}>
              {mmk(isSpec?pp:calc?.winnerGets||0)}
            </div>
            <div style={{fontSize:12,color:"rgba(255,255,255,0.4)",fontFamily:"'DM Mono',monospace",marginTop:2}}>
              {isSpec?"Prize Pool အပြည့်":"ဆုရသူ ရမည့် ငွေ"}
            </div>
            {!isSpec && r?.winningBid && calc && (
              <div style={{display:"flex",gap:8,marginTop:12,flexWrap:"wrap"}}>
                <Pill label="Winning Bid" val={mmk(r.winningBid)} color="#ef4444"/>
                <Pill label="တစ်ကွက်ပေး" val={mmk(calc.payPerSlot)} color="#22c55e"/>
                {calc.saving>0&&<Pill label="သက်သာ" val={mmk(calc.saving)} color={cfg.accent}/>}
              </div>
            )}
            {isSpec && <div style={{fontSize:12,color:"rgba(255,255,255,0.4)",fontFamily:"'DM Mono',monospace",marginTop:8}}>တစ်ကွက် {mmk(cfg.amountPerSlot)} ပေးရမည်</div>}
            {winner && <div style={{marginTop:12,display:"flex",alignItems:"center",gap:8,background:"rgba(255,255,255,0.06)",borderRadius:10,padding:"8px 12px"}}>
              <span style={{fontSize:16}}>🏆</span>
              <span style={{fontSize:13,color:"#fff",fontWeight:700}}>{winner.name}</span>
              <span style={{fontSize:12,color:cfg.accent,fontFamily:"'DM Mono',monospace",marginLeft:"auto"}}>{mmk(isSpec?pp:calc?.winnerGets)}</span>
            </div>}
            {r && <div style={{marginTop:14}}>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"rgba(255,255,255,0.4)",fontFamily:"'DM Mono',monospace",marginBottom:5}}>
                <span>{fullyN}/{members.length} ဦး ပေးပြီး</span>
                <span>{mmk(coll)} / {mmk(totExp)}</span>
              </div>
              <div style={{height:4,background:"rgba(255,255,255,0.1)",borderRadius:2,overflow:"hidden"}}>
                <div style={{width:`${members.length?(fullyN/members.length)*100:0}%`,height:"100%",background:cfg.accent,borderRadius:2,transition:"width 0.5s"}}/>
              </div>
            </div>}
          </div>

          {/* Auction inputs */}
          {r&&!isSpec&&!r.winningBid&&!r.closed&&(
            <div className="section"><div className="sec-lbl">Auction ရလဒ်</div>
              <AuctionInput roundId={r.id} basePrice={base} members={members} onSave={setAuction} notify={notify} prizePool={pp} totalSlots={cfg.totalSlots} minInc={cfg.minIncrement} accent={cfg.accent}/>
            </div>
          )}
          {r&&isSpec&&!r.winnerId&&!r.closed&&(
            <div className="section">
              <div className="sec-lbl">{isDai?"ဒိုင်ရွေးပါ":"နောက်ဆုံးကျန်သူ ရွေးပါ"}</div>
              <div className="card">
                <WinnerSelect members={members} value="" onChange={wid=>setAuction(r.id,null,wid)} accent={cfg.accent}/>
              </div>
            </div>
          )}
          {r&&!isSpec&&r.winningBid&&!r.closed&&(
            <div style={{marginBottom:14}}>
              <button className="ghost-btn" onClick={()=>setModal({type:"edit-auction",roundId:r.id,basePrice:base,members,currentBid:r.winningBid,currentWinner:r.winnerId})}>✏ Auction ပြင်မည်</button>
            </div>
          )}

          {/* Summary stats */}
          {r&&perSlot&&<div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:8,marginBottom:16}}>
            {[{l:"ပေးပြီး",v:`${fullyN}`,c:"#22c55e"},{l:"ကျန်",v:`${members.length-fullyN}`,c:"#ef4444"},{l:"ရငွေ",v:mmk(coll),c:cfg.accent},{l:"ပစ်မှတ်",v:mmk(totExp),c:"rgba(255,255,255,0.5)"}].map(x=>(
              <div key={x.l} style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:10,padding:"10px 8px",textAlign:"center"}}>
                <div style={{fontSize:8,color:"rgba(255,255,255,0.35)",fontFamily:"'DM Mono',monospace",letterSpacing:1,textTransform:"uppercase",marginBottom:3}}>{x.l}</div>
                <div style={{fontSize:14,fontWeight:800,color:x.c}}>{x.v}</div>
              </div>
            ))}
          </div>}

          {/* Payment list */}
          {r&&(
            <div className="section">
              <div className="sec-lbl">ငွေပေးမှတ်တမ်း</div>
              <div style={{display:"flex",flexDirection:"column",gap:6}}>
                {members.map((m,i)=>{
                  const mPmts=slotsPaid(m.id,r.id);
                  const full=mPmts.length>=m.slots;
                  const isWin=r.winnerId===m.id;
                  const expAmt=perSlot?perSlot*m.slots:null;
                  return (
                    <div key={m.id} className={`pay-row ${full?"pay-row-done":""}`} style={{"--accent":cfg.accent}}>
                      <div style={{display:"flex",gap:10,flex:1,minWidth:0,alignItems:"flex-start"}}>
                        <div style={{width:34,height:34,borderRadius:"50%",background:mc(i),display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,color:"#fff",flexShrink:0,fontFamily:"'DM Mono',monospace"}}>{ini(m.name)}</div>
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontSize:13,fontWeight:700,color:"#fff",display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>
                            {m.name}
                            {m.slots===2&&<span style={{fontSize:9,background:cfg.accent+"22",color:cfg.accent,border:`1px solid ${cfg.accent}44`,padding:"1px 6px",borderRadius:4,fontFamily:"'DM Mono',monospace"}}>×2</span>}
                            {isWin&&<span style={{fontSize:9,background:"#fbbf2422",color:"#fbbf24",border:"1px solid #fbbf2444",padding:"1px 6px",borderRadius:4}}>🏆 Winner</span>}
                          </div>
                          {m.slots===2?(
                            <div style={{marginTop:5,display:"flex",flexDirection:"column",gap:3}}>
                              {[1,2].map(si=>{
                                const sp=mPmts.find(p=>p.slotIndex===si);
                                return <div key={si} style={{display:"flex",alignItems:"center",gap:6,fontSize:11}}>
                                  <span style={{color:"rgba(255,255,255,0.25)",fontFamily:"'DM Mono',monospace",minWidth:36}}>Slot {si}</span>
                                  {sp?<span style={{color:cfg.accent,fontFamily:"'DM Mono',monospace",display:"flex",alignItems:"center",gap:5}}>{mmk(sp.amount)}{!r.closed&&<button className="del-btn" onClick={()=>deletePayment(sp.id)}>✕</button>}</span>
                                    :<span style={{color:"rgba(255,255,255,0.2)",fontStyle:"italic"}}>{expAmt?mmk(perSlot):"—"}</span>}
                                </div>;
                              })}
                            </div>
                          ):(mPmts[0]?
                            <div style={{fontSize:12,color:cfg.accent,fontFamily:"'DM Mono',monospace",marginTop:3,display:"flex",alignItems:"center",gap:8}}>
                              {mmk(mPmts[0].amount)}
                              {mPmts[0].note&&<span style={{color:"rgba(255,255,255,0.3)",fontSize:10}}>· {mPmts[0].note}</span>}
                              {!r.closed&&<button className="del-btn" onClick={()=>deletePayment(mPmts[0].id)}>✕</button>}
                            </div>
                            :<div style={{fontSize:11,color:"rgba(255,255,255,0.2)",marginTop:3,fontFamily:"'DM Mono',monospace"}}>{expAmt?"ထည့်ရမည်: " + mmk(expAmt):"ဈေးစောင့်"}</div>
                          )}
                        </div>
                      </div>
                      <div style={{flexShrink:0,display:"flex",flexDirection:"column",alignItems:"flex-end",gap:6}}>
                        {full?<div style={{fontSize:18,color:"#22c55e"}}>✓</div>
                          :!r.closed&&expAmt?<button className="pay-btn" style={{"--accent":cfg.accent}}
                            onClick={()=>setModal({type:"pay",memberId:m.id,memberName:m.name,roundId:r.id,slots:m.slots,paidSlots:mPmts.map(p=>p.slotIndex),defaultAmt:perSlot})}>
                            {mPmts.length>0?"Slot 2":"ငွေထည့်"}
                          </button>:null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Close round */}
          {r&&!r.closed&&r.winnerId&&calc&&(
            <div className="section">
              {allFP?<button className="primary-btn" style={{"--accent":cfg.accent}}
                onClick={()=>setModal({type:"confirm",msg:"Round " + activeRn + " ပိတ်မလား?\n" + (winner?.name||"") + " သို့ " + mmk(isSpec?pp:calc.winnerGets) + " ပေးမည်",onOk:()=>closeRoundFn(r.id)})}>
                ✓ အဝိုင်းပိတ်မည်
              </button>:<div style={{textAlign:"center",padding:14,fontSize:12,color:"rgba(255,255,255,0.3)",fontFamily:"'DM Mono',monospace",border:"1px dashed rgba(255,255,255,0.08)",borderRadius:12}}>⏳ ငွေအားလုံးမရသေး ({members.length-fullyN} ဦး ကျန်)</div>}
            </div>
          )}
          {r?.closed&&<div style={{background:"rgba(34,197,94,0.08)",border:"1px solid rgba(34,197,94,0.2)",borderRadius:12,padding:14,textAlign:"center",color:"#22c55e",fontSize:13}}>
            ✓ Round {activeRn} ပိတ်ပြီး{winner?" — " + winner.name + " " + mmk(isSpec?pp:calc?.winnerGets) + " ရပြီး":""}
          </div>}
          {!r&&<div style={{textAlign:"center",paddingTop:20}}>
            <div style={{fontSize:12,color:"rgba(255,255,255,0.25)",fontFamily:"'DM Mono',monospace",marginBottom:12}}>Round {activeRn} မဖွင့်ရသေး</div>
            <button className="primary-btn" style={{"--accent":cfg.accent}} onClick={()=>openNewRound(activeRn)}>Round {activeRn} ဖွင့်မည်</button>
          </div>}
        </div>

        {modal&&<ModalShell onClose={()=>setModal(null)}>
          {modal.type==="edit-auction"&&<EditAuctionModal {...modal} onSave={setAuction} onClose={()=>setModal(null)} prizePool={pp} totalSlots={cfg.totalSlots} minInc={cfg.minIncrement} accent={cfg.accent}/>}
          {modal.type==="pay"&&<PayModal {...modal} onSave={recordPayment} onClose={()=>setModal(null)} accent={cfg.accent}/>}
          {modal.type==="confirm"&&<ConfirmModal msg={modal.msg} onOk={()=>{modal.onOk();setModal(null);}} onClose={()=>setModal(null)} accent={cfg.accent}/>}
        </ModalShell>}
        {toast&&<Toast msg={toast.msg} ok={toast.ok} accent={cfg.accent}/>}
      </div>
    );
  }

  // ── MAIN ──
  return (
    <div style={S.wrap}>
      <style>{CSS}</style>
      <div className="mesh-bg"/>
      <TopBar cfg={cfg} onBack={()=>setPhase("select")} title="Dashboard"
        right={<button className="ghost-btn" onClick={()=>setModal({type:"confirm",msg:cfg.name + " ကလပ် အားလုံးဖျက်မလား?",onOk:()=>resetClub(activeClub)})}>↺ Reset</button>}
      />

      <div className="page">
        {/* Hero stats */}
        <div className="hero-stats" style={{"--accent":cfg.accent}}>
          <div style={{textAlign:"center"}}>
            <div style={{fontSize:10,color:cfg.accent,fontFamily:"'DM Mono',monospace",letterSpacing:2,textTransform:"uppercase",marginBottom:4}}>Prize Pool</div>
            <div style={{fontSize:32,fontWeight:800,color:"#fff",letterSpacing:-1}}>{mmk(pp)}</div>
            <div style={{fontSize:11,color:"rgba(255,255,255,0.3)",fontFamily:"'DM Mono',monospace",marginTop:2}}>{cfg.name} · {cfg.totalSlots} ကွက် · {cfg.totalRounds} အဝိုင်း</div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginTop:16}}>
            {[{l:"ပေးပြီးငွေ",v:mmk(allPaid),c:cfg.accent},{l:"ပြီးအဝိုင်း",v:`${doneRounds}/${cfg.totalRounds}`,c:"#22c55e"},{l:"ကျန်",v:`${cfg.totalRounds-doneRounds}`,c:"rgba(255,255,255,0.6)"}].map(x=>(
              <div key={x.l} style={{background:"rgba(255,255,255,0.06)",borderRadius:12,padding:"12px 8px",textAlign:"center"}}>
                <div style={{fontSize:8,color:"rgba(255,255,255,0.35)",fontFamily:"'DM Mono',monospace",letterSpacing:1,textTransform:"uppercase",marginBottom:4}}>{x.l}</div>
                <div style={{fontSize:16,fontWeight:800,color:x.c}}>{x.v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Rounds grid */}
        <div className="section">
          <div className="sec-lbl">အဝိုင်းများ</div>
          <div style={{display:"grid",gridTemplateColumns:`repeat(${cfg.totalRounds<=20?4:5},1fr)`,gap:5}}>
            {Array.from({length:cfg.totalRounds},(_,i)=>i+1).map(n=>{
              const rr=roundByNum(n);
              const isDn=n===cfg.daiRound, isLn=n===cfg.lastRound;
              const cc=rr?calcRound(n,cfg,rr.winningBid):null;
              const pN=rr?members.filter(m=>slotsPaid(m.id,rr.id).length>=m.slots).length:0;
              const wnr=rr?.winnerId?memberById(rr.winnerId):null;
              const done=rr?.closed, open=rr&&!rr.closed;
              return (
                <div key={n} onClick={()=>{setActiveRn(n);setPhase("round");}}
                  className="rg-card"
                  style={{background:done?"rgba(34,197,94,0.06)":open?"rgba(255,255,255,0.06)":"rgba(255,255,255,0.02)",
                    border:`1px solid ${done?"rgba(34,197,94,0.2)":open?cfg.accent+"44":"rgba(255,255,255,0.06)"}`,
                    boxShadow:open?`0 0 12px ${cfg.accentGlow}`:""
                  }}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",width:"100%"}}>
                    <span style={{fontSize:9,fontFamily:"'DM Mono',monospace",fontWeight:700,color:done?"#22c55e":open?cfg.accent:"rgba(255,255,255,0.3)"}}>R{n}</span>
                    {done&&<span style={{fontSize:9,color:"#22c55e"}}>✓</span>}
                    {open&&<span style={{width:5,height:5,borderRadius:"50%",background:cfg.accent,display:"block",animation:"pulse 1.5s infinite"}}/>}
                  </div>
                  <div style={{fontSize:8,color:isDn||isLn?cfg.accent:"rgba(255,255,255,0.3)",fontFamily:"'DM Mono',monospace",marginTop:2,fontWeight:isDn||isLn?700:400}}>
                    {isDn?"ဒိုင်":isLn?"နောက်ဆုံး":mmk(cfg.basePrices[n])}
                  </div>
                  {rr&&cc&&<div style={{fontSize:8,color:"#22c55e",fontFamily:"'DM Mono',monospace",marginTop:1}}>{mmk(cc.payPerSlot)}</div>}
                  {rr&&<div style={{width:"100%",height:2,background:"rgba(255,255,255,0.06)",borderRadius:1,marginTop:4,overflow:"hidden"}}>
                    <div style={{width:`${members.length?(pN/members.length)*100:0}%`,height:"100%",background:cfg.accent,borderRadius:1}}/>
                  </div>}
                  {wnr&&<div style={{fontSize:7,color:cfg.accent,marginTop:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",width:"100%",textAlign:"center"}}>🏆{wnr.name.split(" ")[0]}</div>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Member table */}
        <div className="section">
          <div className="sec-lbl">အဖွဲ့သားများ</div>
          <div className="member-table">
            <div className="mt-hdr">
              <div>အမည်</div><div style={{textAlign:"center"}}>ကွက်</div>
              <div style={{textAlign:"center"}}>အဝိုင်း</div><div style={{textAlign:"right"}}>ပေးပြီး</div>
              <div style={{textAlign:"center"}}>ယခု</div>
            </div>
            {members.map((m,i)=>{
              const tp=totalPaidBy(m.id);
              const rc=new Set(payments.filter(p=>p.memberId===m.id).map(p=>p.roundId)).size;
              const won=rounds.filter(r=>r.winnerId===m.id);
              const cp=openRound?slotsPaid(m.id,openRound.id):[];
              const cf=openRound?cp.length>=m.slots:null;
              return (
                <div key={m.id} className="mt-row" style={{background:cf===true?"rgba(34,197,94,0.04)":cf===false?"rgba(239,68,68,0.04)":""}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,minWidth:0}}>
                    <div style={{width:26,height:26,borderRadius:"50%",background:mc(i),display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:800,color:"#fff",flexShrink:0,fontFamily:"'DM Mono',monospace"}}>{ini(m.name)}</div>
                    <div style={{minWidth:0}}>
                      <div style={{fontSize:12,fontWeight:700,color:"#fff",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
                        {m.name}{m.slots===2&&<span style={{fontSize:8,color:cfg.accent,fontFamily:"'DM Mono',monospace",marginLeft:4}}>×2</span>}
                      </div>
                      {won.length>0&&<div style={{fontSize:8,color:cfg.accent,fontFamily:"'DM Mono',monospace"}}>🏆 R{won.map(r=>r.number).join(",")}</div>}
                    </div>
                  </div>
                  <div style={{textAlign:"center",fontSize:12,color:cfg.accent,fontFamily:"'DM Mono',monospace",fontWeight:700}}>{m.slots}</div>
                  <div style={{textAlign:"center",fontSize:11,color:"rgba(255,255,255,0.3)",fontFamily:"'DM Mono',monospace"}}>{rc}</div>
                  <div style={{textAlign:"right",fontSize:11,color:"rgba(255,255,255,0.7)",fontFamily:"'DM Mono',monospace"}}>{mmk(tp)}</div>
                  <div style={{textAlign:"center",fontSize:11}}>
                    {cf===true&&<span style={{color:"#22c55e",fontWeight:700}}>✓</span>}
                    {cf===false&&<span style={{color:"#ef4444"}}>⏳</span>}
                    {cf===null&&<span style={{color:"rgba(255,255,255,0.15)"}}>—</span>}
                  </div>
                </div>
              );
            })}
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 14px",borderTop:"1px solid rgba(255,255,255,0.06)"}}>
              <span style={{fontSize:9,color:"rgba(255,255,255,0.2)",fontFamily:"'DM Mono',monospace"}}>SUJAY · {payments.length} records · auto-saved</span>
              <span style={{fontSize:14,fontWeight:800,color:cfg.accent,fontFamily:"'DM Mono',monospace"}}>{mmk(allPaid)}</span>
            </div>
          </div>
        </div>
      </div>

      {modal&&<ModalShell onClose={()=>setModal(null)}>
        {modal.type==="confirm"&&<ConfirmModal msg={modal.msg} onOk={()=>{modal.onOk();setModal(null);}} onClose={()=>setModal(null)} accent={cfg.accent}/>}
      </ModalShell>}
      {toast&&<Toast msg={toast.msg} ok={toast.ok} accent={cfg.accent}/>}
    </div>
  );
}

// ─── Coin Logo ─────────────────────────────────────────────────────────────────
function GemLogo({size=32, accent="#fbbf24"}) {
  // Always gold coin regardless of club accent
  const gold = "#fbbf24";
  const goldD = "#f59e0b";
  const goldL = "#fde68a";
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      {/* Outer coin ring */}
      <circle cx="20" cy="20" r="18" fill={`${gold}18`} stroke={gold} strokeWidth="1.5"/>
      {/* Inner coin face */}
      <circle cx="20" cy="20" r="14" fill={`${gold}22`} stroke={goldD} strokeWidth="1"/>
      {/* Shine arc top-left */}
      <path d="M10 14 Q14 9 20 8" stroke={goldL} strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6"/>
      {/* ks text */}
      <text x="20" y="17" textAnchor="middle" fontSize="7" fontWeight="800"
        fontFamily="'DM Mono', monospace" fill={gold} letterSpacing="0.5">ks</text>
      {/* Divider line */}
      <line x1="13" y1="20" x2="27" y2="20" stroke={goldD} strokeWidth="0.8" opacity="0.6"/>
      {/* Bottom decorative dots */}
      <circle cx="16" cy="24" r="1.2" fill={gold} opacity="0.7"/>
      <circle cx="20" cy="25" r="1.2" fill={gold} opacity="0.9"/>
      <circle cx="24" cy="24" r="1.2" fill={gold} opacity="0.7"/>
      {/* Outer notch marks */}
      {[0,45,90,135,180,225,270,315].map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = 20 + 16 * Math.cos(rad);
        const y1 = 20 + 16 * Math.sin(rad);
        const x2 = 20 + 18 * Math.cos(rad);
        const y2 = 20 + 18 * Math.sin(rad);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={gold} strokeWidth="1" opacity="0.4"/>;
      })}
    </svg>
  );
}

// ─── TopBar ───────────────────────────────────────────────────────────────────
function TopBar({cfg, onBack, title, right}) {
  return (
    <div style={{background:"rgba(0,0,0,0.4)",backdropFilter:"blur(20px)",borderBottom:"1px solid rgba(255,255,255,0.06)",padding:"12px 16px",display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:100}}>
      <div style={{display:"flex",alignItems:"center",gap:10}}>
        <button onClick={onBack} style={{background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.1)",color:"rgba(255,255,255,0.7)",fontFamily:"'DM Mono',monospace",fontSize:11,padding:"5px 10px",borderRadius:8,cursor:"pointer"}}>←</button>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <GemLogo size={22} accent={cfg.accent}/>
          <div>
            <div style={{fontSize:13,fontWeight:800,color:"#fff",letterSpacing:0.3}}>SUJAY</div>
            <div style={{fontSize:8,color:cfg.accent,fontFamily:"'DM Mono',monospace",letterSpacing:1}}>{title}</div>
          </div>
        </div>
      </div>
      {right && <div>{right}</div>}
    </div>
  );
}

// ─── Setup Wizard ─────────────────────────────────────────────────────────────
function SetupWizard({cfg, onFinish}) {
  const [step,setStep]=useState(1);
  const [n,setN]=useState(cfg.totalSlots);
  const [members,setMembers]=useState([]);
  const ts=tSlots(members), rem=cfg.totalSlots-ts, exact=ts===cfg.totalSlots, full=ts>=cfg.totalSlots;
  function upd(i,f,v){setMembers(p=>p.map((m,idx)=>idx===i?{...m,[f]:v}:m));}
  function trySet(i,s){const o=ts-members[i].slots;if(o+s>cfg.totalSlots)return;upd(i,"slots",s);}
  function go2(){setMembers(Array.from({length:Math.max(2,Math.min(cfg.totalSlots,parseInt(n)||cfg.totalSlots))},(_,i)=>({id:uid(),name:"",slots:1})));setStep(2);}

  return (
    <div className="page">
      <div style={{display:"flex",justifyContent:"center",gap:8,margin:"16px 0 24px"}}>
        {[1,2,3].map(s=><div key={s} style={{width:28,height:28,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'DM Mono',monospace",fontSize:10,fontWeight:700,border:`2px solid ${step===s?cfg.accent:step>s?"#22c55e":"rgba(255,255,255,0.1)"}`,color:step===s?cfg.accent:step>s?"#22c55e":"rgba(255,255,255,0.2)",background:step===s?cfg.accent+"11":step>s?"rgba(34,197,94,0.08)":"transparent"}}>{step>s?"✓":s}</div>)}
      </div>

      {step===1&&<div className="card">
        <div style={{fontSize:18,fontWeight:800,color:"#fff",marginBottom:4}}>{cfg.name} ကလပ် ဖွင့်မည်</div>
        <div style={{fontSize:11,color:"rgba(255,255,255,0.3)",fontFamily:"'DM Mono',monospace",marginBottom:20}}>{cfg.totalSlots} ကွက် · {mmk(cfg.amountPerSlot)}/ကွက် · Prize Pool {mmk(cfg.amountPerSlot*cfg.totalSlots)}</div>
        <div style={{background:cfg.accent+"11",border:`1px solid ${cfg.accent}33`,borderRadius:12,padding:"12px 14px",marginBottom:20,display:"flex",gap:10,alignItems:"center"}}>
          <span style={{fontSize:16}}>🔒</span>
          <div style={{fontSize:11,color:cfg.accent,fontFamily:"'DM Mono',monospace"}}>ကွက် = {cfg.totalSlots} ကွက် (ပုံသေ) · တစ်ဦး ×1 သို့မဟုတ် ×2 ကွက်ယူနိုင်</div>
        </div>
        <label style={S.lbl}>လူဦးရေ</label>
        <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:20,margin:"16px 0"}}>
          <button onClick={()=>setN(x=>Math.max(2,x-1))} style={{...S.circleBtn,"--accent":cfg.accent}}>−</button>
          <div style={{fontSize:48,fontWeight:800,color:cfg.accent,minWidth:72,textAlign:"center"}}>{n}</div>
          <button onClick={()=>setN(x=>Math.min(cfg.totalSlots,x+1))} style={{...S.circleBtn,"--accent":cfg.accent}}>+</button>
        </div>
        <button className="primary-btn" style={{"--accent":cfg.accent,marginTop:8}} onClick={go2}>ဆက်သွားမည် →</button>
      </div>}

      {step===2&&<div>
        <div style={{fontSize:16,fontWeight:800,color:"#fff",marginBottom:12}}>ကွက်ခွဲဝေပါ</div>
        <div className="card" style={{marginBottom:12}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
            <span style={{fontSize:14,fontWeight:800,color:"#fff",fontFamily:"'DM Mono',monospace"}}>{ts}/{cfg.totalSlots} ကွက်</span>
            {exact?<span style={{fontSize:11,color:"#22c55e",fontFamily:"'DM Mono',monospace",fontWeight:700}}>✓ ပြည့်ပြီ</span>:rem>0?<span style={{fontSize:11,color:cfg.accent,fontFamily:"'DM Mono',monospace"}}>{rem} ကျန်</span>:<span style={{fontSize:11,color:"#ef4444",fontFamily:"'DM Mono',monospace"}}>ကျော်</span>}
          </div>
          <div style={{height:6,background:"rgba(255,255,255,0.06)",borderRadius:3,overflow:"hidden",marginBottom:8}}>
            <div style={{width:`${(ts/cfg.totalSlots)*100}%`,height:"100%",background:exact?"#22c55e":full?"#ef4444":cfg.accent,borderRadius:3,transition:"width 0.3s"}}/>
          </div>
          <div style={{display:"flex",gap:2,flexWrap:"wrap"}}>
            {Array.from({length:cfg.totalSlots},(_,i)=><div key={i} style={{width:12,height:7,borderRadius:2,background:i<ts?cfg.accent:"rgba(255,255,255,0.06)",transition:"background 0.2s"}}/>)}
          </div>
        </div>
        {!exact&&<div style={{background:"rgba(239,68,68,0.08)",border:"1px solid rgba(239,68,68,0.2)",borderRadius:8,padding:"8px 12px",fontSize:11,color:"#f87171",fontFamily:"'DM Mono',monospace",marginBottom:10}}>
          {ts<cfg.totalSlots?"⚠ " + rem + " ကွက် ကျန်သေး":"⛔ " + cfg.totalSlots + " ကျော်"}
        </div>}
        <div style={{display:"flex",flexDirection:"column",gap:6,marginBottom:14}}>
          {members.map((m,i)=>{
            const c2=(ts-m.slots+2)<=cfg.totalSlots;
            return <div key={m.id} style={{display:"flex",alignItems:"center",gap:7}}>
              <div style={{width:20,fontSize:10,color:"rgba(255,255,255,0.2)",fontFamily:"'DM Mono',monospace",textAlign:"right",flexShrink:0}}>{i+1}</div>
              <input style={S.inp} placeholder={"အမည် " + (i+1)} value={m.name} onChange={e=>upd(i,"name",e.target.value)}/>
              <div style={{display:"flex",gap:4}}>
                {[1,2].map(s=><button key={s} onClick={()=>trySet(i,s)} style={{background:m.slots===s?cfg.accent+"22":"rgba(255,255,255,0.04)",border:`1px solid ${m.slots===s?cfg.accent:"rgba(255,255,255,0.1)"}`,color:m.slots===s?cfg.accent:"rgba(255,255,255,0.3)",fontFamily:"'DM Mono',monospace",fontSize:11,padding:"5px 9px",borderRadius:6,cursor:!c2&&m.slots!==s&&s===2?"not-allowed":"pointer",opacity:!c2&&m.slots!==s&&s===2?0.25:1}}>×{s}</button>)}
              </div>
            </div>;
          })}
        </div>
        <div style={{display:"flex",gap:8}}>
          <button className="ghost-btn" onClick={()=>setStep(1)}>← ပြန်</button>
          <button className="primary-btn" style={{"--accent":cfg.accent,flex:1,opacity:exact&&!members.some(m=>!m.name.trim())?1:0.4}} onClick={()=>{if(members.some(m=>!m.name.trim())||!exact)return;setStep(3);}}>ဆက်သွားမည် →</button>
        </div>
      </div>}

      {step===3&&<div className="card">
        <div style={{fontSize:16,fontWeight:800,color:"#fff",marginBottom:16}}>အတည်ပြုပါ</div>
        <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:16}}>
          {[["ကလပ်",cfg.name,cfg.accent],["လူဦးရေ",members.length + " ဦး","#fff"],["ကွက်",cfg.totalSlots + " ကွက်",cfg.accent],["တစ်ကွက်/လ",mmk(cfg.amountPerSlot),"#fff"],["Prize Pool",mmk(cfg.amountPerSlot*cfg.totalSlots),cfg.accent]].map(([l,v,c])=>(
            <div key={l} style={{display:"flex",justifyContent:"space-between",fontSize:13,padding:"6px 0",borderBottom:"1px solid rgba(255,255,255,0.04)"}}>
              <span style={{color:"rgba(255,255,255,0.4)"}}>{l}</span>
              <span style={{color:c,fontWeight:700,fontFamily:"'DM Mono',monospace"}}>{v}</span>
            </div>
          ))}
        </div>
        <div style={{maxHeight:140,overflowY:"auto",display:"flex",flexDirection:"column",gap:4,marginBottom:16}}>
          {members.map((m,i)=><div key={m.id} style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"rgba(255,255,255,0.4)",fontFamily:"'DM Mono',monospace",padding:"3px 0"}}>
            <span>{m.name}</span>
            <span style={{color:cfg.accent}}>{m.slots===2?"×2 · ":""}{mmk(cfg.amountPerSlot*m.slots)}/လ</span>
          </div>)}
        </div>
        <div style={{display:"flex",gap:8}}>
          <button className="ghost-btn" onClick={()=>setStep(2)}>← ပြန်</button>
          <button className="primary-btn" style={{"--accent":cfg.accent,flex:1}} onClick={()=>onFinish(members)}>✓ ကလပ်ဖွင့်မည်</button>
        </div>
      </div>}
    </div>
  );
}

// ─── Modals ───────────────────────────────────────────────────────────────────
function AuctionInput({roundId,basePrice,members,onSave,notify,prizePool,totalSlots,minInc,accent}){
  const [bid,setBid]=useState(""); const [winner,setWinner]=useState("");
  const bv=parseFloat(bid)||0; const valid=bv>=basePrice&&bv>0;
  const wg=valid?prizePool-bv:0; const ps=wg?Math.round(wg/totalSlots):0;
  return <div className="card">
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14}}>
      <div><div style={S.lbl}>ကြမ်းခင်းစျေး</div><div style={{fontSize:16,fontWeight:800,color:accent,fontFamily:"'DM Mono',monospace"}}>{mmk(basePrice)}</div></div>
      <div><div style={S.lbl}>အနည်းဆုံးတိုး</div><div style={{fontSize:16,fontWeight:800,color:accent,fontFamily:"'DM Mono',monospace"}}>{mmk(minInc)}</div></div>
    </div>
    <label style={S.lbl}>အနိုင်ဈေး (ks)</label>
    <input style={S.inp} type="number" step={minInc} min={basePrice} placeholder={String(basePrice)} value={bid} onChange={e=>setBid(e.target.value)}/>
    {!valid&&bv>0&&<div style={{fontSize:11,color:"#ef4444",fontFamily:"'DM Mono',monospace",marginTop:4}}>ကြမ်းခင်းစျေး {mmk(basePrice)} ကျော်ရမည်</div>}
    {valid&&<div style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:10,padding:12,marginTop:10,display:"flex",flexDirection:"column",gap:4}}>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"rgba(255,255,255,0.4)",fontFamily:"'DM Mono',monospace"}}><span>Prize Pool</span><span>{mmk(prizePool)}</span></div>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#ef4444",fontFamily:"'DM Mono',monospace"}}><span>− Winning Bid</span><span>− {mmk(bv)}</span></div>
      <div style={{height:1,background:"rgba(255,255,255,0.06)",margin:"4px 0"}}/>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:14,fontWeight:800,color:accent,fontFamily:"'DM Mono',monospace"}}><span>ဆုရသူ ရငွေ</span><span>{mmk(wg)}</span></div>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:14,fontWeight:800,color:"#22c55e",fontFamily:"'DM Mono',monospace"}}><span>တစ်ဦးထည့်ရမည်</span><span>{mmk(ps)}</span></div>
    </div>}
    <label style={{...S.lbl,marginTop:14}}>ဆုရသူ</label>
    <WinnerSelect members={members} value={winner} onChange={setWinner} accent={accent}/>
    <button className="primary-btn" style={{"--accent":accent,marginTop:12,opacity:valid&&winner?1:0.4}} onClick={()=>{if(!valid||!winner)return notify("ဈေးနှင့် ဆုရသူ ထည့်ပါ",false);onSave(roundId,bv,winner);}}>✓ Auction သိမ်းမည်</button>
  </div>;
}

function WinnerSelect({members,value,onChange,accent}){
  return <select style={{...S.inp,borderColor:value?accent:"rgba(255,255,255,0.1)"}} value={value} onChange={e=>onChange(e.target.value)}>
    <option value="">— ဆုရသူရွေးပါ —</option>
    {members.map(m=><option key={m.id} value={m.id}>{m.name}{m.slots===2?" (×2)":""}</option>)}
  </select>;
}

function EditAuctionModal({roundId,basePrice,members,currentBid,currentWinner,onSave,onClose,prizePool,totalSlots,minInc,accent}){
  const [bid,setBid]=useState(currentBid||""); const [winner,setWinner]=useState(currentWinner||"");
  const bv=parseFloat(bid)||0; const valid=bv>=basePrice; const wg=valid?prizePool-bv:0; const ps=wg?Math.round(wg/totalSlots):0;
  return <div><div style={{fontSize:16,fontWeight:800,color:"#fff",marginBottom:16}}>Auction ပြင်မည်</div>
    <label style={S.lbl}>ကြမ်းခင်းစျေး: {mmk(basePrice)}</label>
    <label style={{...S.lbl,marginTop:10}}>အနိုင်ဈေး (ks)</label>
    <input style={S.inp} type="number" step={minInc} value={bid} onChange={e=>setBid(e.target.value)} autoFocus/>
    {valid&&bv>0&&<div style={{marginTop:8,display:"flex",flexDirection:"column",gap:3}}>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:13,fontWeight:800,color:accent,fontFamily:"'DM Mono',monospace"}}><span>ဆုရသူ ရမည်</span><span>{mmk(wg)}</span></div>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:13,fontWeight:800,color:"#22c55e",fontFamily:"'DM Mono',monospace"}}><span>တစ်ကွက်ပေးရမည်</span><span>{mmk(ps)}</span></div>
    </div>}
    <label style={{...S.lbl,marginTop:10}}>ဆုရသူ</label>
    <WinnerSelect members={members} value={winner} onChange={setWinner} accent={accent}/>
    <div style={{display:"flex",gap:8,marginTop:16}}>
      <button className="ghost-btn" onClick={onClose}>မလုပ်တော့</button>
      <button className="primary-btn" style={{"--accent":accent,flex:1}} onClick={()=>{onSave(roundId,bv,winner);onClose();}}>သိမ်းမည်</button>
    </div>
  </div>;
}

function PayModal({memberId,memberName,roundId,slots,paidSlots,defaultAmt,onSave,onClose,accent}){
  const unpaid=[1,2].slice(0,slots).filter(s=>!paidSlots.includes(s));
  const [si,setSi]=useState(String(unpaid[0]||1)); const [amt,setAmt]=useState(String(defaultAmt||"")); const [note,setNote]=useState("");
  return <div>
    <div style={{fontSize:16,fontWeight:800,color:"#fff",marginBottom:4}}>ငွေပေးချေမှတ်တမ်း</div>
    <div style={{fontSize:12,color:"rgba(255,255,255,0.4)",fontFamily:"'DM Mono',monospace",marginBottom:14}}>{memberName}</div>
    {slots===2&&unpaid.length>1&&<><label style={S.lbl}>Slot ရွေးပါ</label>
      <div style={{display:"flex",gap:8,marginBottom:12}}>
        {unpaid.map(s=><button key={s} onClick={()=>setSi(String(s))} style={{flex:1,background:si===String(s)?accent+"22":"rgba(255,255,255,0.04)",border:`1px solid ${si===String(s)?accent:"rgba(255,255,255,0.1)"}`,color:si===String(s)?accent:"rgba(255,255,255,0.4)",fontFamily:"'DM Mono',monospace",fontSize:12,padding:10,borderRadius:8,cursor:"pointer"}}>Slot {s}</button>)}
      </div></>}
    <label style={S.lbl}>ငွေပမာဏ (ks)</label>
    <input style={S.inp} type="number" value={amt} onChange={e=>setAmt(e.target.value)} autoFocus/>
    <label style={{...S.lbl,marginTop:10}}>မှတ်ချက်</label>
    <input style={S.inp} placeholder="ငွေသား / လွှဲပို့..." value={note} onChange={e=>setNote(e.target.value)}/>
    <div style={{display:"flex",gap:8,marginTop:16}}>
      <button className="ghost-btn" onClick={onClose}>မလုပ်တော့</button>
      <button className="primary-btn" style={{"--accent":accent,flex:1}} onClick={()=>{onSave(memberId,roundId,parseInt(si),amt,note);onClose();}}>သိမ်းမည်</button>
    </div>
  </div>;
}

function ConfirmModal({msg,onOk,onClose,accent}){
  return <div>
    <div style={{fontSize:16,fontWeight:800,color:"#fff",marginBottom:12}}>အတည်ပြုမည်</div>
    <div style={{fontSize:12,color:"rgba(255,255,255,0.5)",fontFamily:"'DM Mono',monospace",lineHeight:1.8,whiteSpace:"pre-line",marginBottom:20}}>{msg}</div>
    <div style={{display:"flex",gap:8}}>
      <button className="ghost-btn" onClick={onClose}>မလုပ်တော့</button>
      <button className="primary-btn" style={{"--accent":accent||"#ef4444",flex:1}} onClick={onOk}>အတည်ပြု</button>
    </div>
  </div>;
}

function ModalShell({children,onClose}){
  return <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.7)",backdropFilter:"blur(8px)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:200,animation:"fadeIn 0.15s"}} onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{background:"#0f0f18",borderRadius:"20px 20px 0 0",border:"1px solid rgba(255,255,255,0.08)",borderBottom:"none",padding:"24px 20px 44px",width:"100%",maxWidth:500,animation:"slideUp 0.2s ease"}}>
      {children}
    </div>
  </div>;
}

function Toast({msg,ok,accent}){
  return <div style={{position:"fixed",bottom:24,left:"50%",transform:"translateX(-50%)",padding:"10px 22px",borderRadius:100,fontSize:12,fontFamily:"'DM Mono',monospace",zIndex:999,whiteSpace:"nowrap",background:ok?accent||"#a78bfa":"#ef4444",color:"#000",fontWeight:700,animation:"slideUp 0.25s",boxShadow:`0 8px 30px ${ok?accent+"44":"rgba(239,68,68,0.4)"}`}}>
    {msg}
  </div>;
}

function Pill({label,val,color}){
  return <div style={{background:color+"15",border:`1px solid ${color}33`,borderRadius:8,padding:"5px 10px",display:"flex",flexDirection:"column",alignItems:"center"}}>
    <div style={{fontSize:8,color:color+"88",fontFamily:"'DM Mono',monospace",letterSpacing:1,textTransform:"uppercase"}}>{label}</div>
    <div style={{fontSize:12,fontWeight:800,color,fontFamily:"'DM Mono',monospace"}}>{val}</div>
  </div>;
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = {
  wrap: { minHeight:"100vh", background:"#080810", fontFamily:"'Noto Serif',Georgia,serif", color:"#fff", position:"relative", overflowX:"hidden" },
  splash: { minHeight:"100vh", background:"#080810", display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column" },
  splashContent: { display:"flex", flexDirection:"column", alignItems:"center", gap:8, position:"relative", zIndex:1 },
  selectWrap: { padding:"20px 18px 60px", maxWidth:480, margin:"0 auto", display:"flex", flexDirection:"column", alignItems:"center" },
  topLogo: { display:"flex", alignItems:"center", gap:10, marginBottom:28, marginTop:10 },
  brandName: { fontSize:20, fontWeight:800, color:"#fff", letterSpacing:2 },
  brandSub: { fontSize:9, color:"rgba(255,255,255,0.3)", fontFamily:"'DM Mono',monospace", letterSpacing:2 },
  lbl: { fontSize:9, color:"rgba(255,255,255,0.35)", fontFamily:"'DM Mono',monospace", display:"block", marginBottom:5, textTransform:"uppercase", letterSpacing:1.5 },
  inp: { width:"100%", background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:10, fontFamily:"'Noto Serif',serif", fontSize:14, color:"#fff", padding:"11px 14px", outline:"none", display:"block", transition:"border-color 0.2s" },
  circleBtn: { width:42, height:42, borderRadius:"50%", background:"var(--accent, #a78bfa)22", border:"1px solid var(--accent, #a78bfa)44", color:"var(--accent, #a78bfa)", fontSize:20, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.2s" },
};

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Noto+Serif:ital,wght@0,400;0,700;1,300&family=DM+Mono:wght@400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
::-webkit-scrollbar{width:3px;} ::-webkit-scrollbar-track{background:transparent;} ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:2px;}

.page{padding:14px 16px 100px;max-width:520px;margin:0 auto;}
.section{margin-bottom:20px;}
.sec-lbl{font-size:9px;text-transform:uppercase;letter-spacing:2.5px;color:rgba(255,255,255,0.2);font-family:'DM Mono',monospace;margin-bottom:10px;}

.mesh-bg{position:fixed;inset:0;pointer-events:none;z-index:0;background:radial-gradient(ellipse 80% 50% at 20% 10%,rgba(124,58,237,0.08) 0%,transparent 60%),radial-gradient(ellipse 60% 40% at 80% 80%,rgba(251,191,36,0.05) 0%,transparent 60%);}

/* Splash */
.splash-bg{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,rgba(124,58,237,0.15) 0%,transparent 70%);}
.splash-title{font-size:36px;font-weight:800;color:#fff;letter-spacing:6px;font-family:'DM Mono',monospace;}
.splash-sub{font-size:11px;color:rgba(255,255,255,0.3);letter-spacing:4px;font-family:'DM Mono',monospace;}
.splash-loader{width:120px;height:2px;background:rgba(255,255,255,0.08);border-radius:1px;margin-top:24px;overflow:hidden;}
.splash-bar{height:100%;background:linear-gradient(90deg,#a78bfa,#fbbf24);border-radius:1px;animation:load 2s ease-in-out forwards;}
@keyframes load{from{width:0}to{width:100%}}

/* Club selector cards */
.club-card{width:100%;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:18px;padding:18px;cursor:pointer;transition:all 0.2s;text-align:left;}
.club-card:hover{background:var(--glow);border-color:var(--accent);transform:translateY(-2px);box-shadow:0 8px 30px rgba(0,0,0,0.3);}

/* Cards */
.card{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:16px;margin-bottom:12px;}

/* Round hero */
.round-hero{background:linear-gradient(135deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02));border:1px solid rgba(255,255,255,0.08);border-top:2px solid var(--accent);border-radius:16px;padding:20px;margin-bottom:16px;}

/* Payment row */
.pay-row{display:flex;align-items:flex-start;justify-content:space-between;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-left:2px solid rgba(255,255,255,0.06);border-radius:12px;padding:12px;gap:10px;transition:all 0.2s;margin-bottom:6px;}
.pay-row-done{background:rgba(34,197,94,0.04);border-left-color:#22c55e;}

/* Rounds grid */
.rg-card{border-radius:10px;padding:8px 6px;cursor:pointer;min-height:68px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:2px;text-align:center;transition:all 0.15s;}
.rg-card:hover{transform:scale(1.05);}

/* Member table */
.member-table{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:14px;overflow:hidden;}
.mt-hdr{display:grid;grid-template-columns:1fr 36px 48px 88px 44px;gap:4px;padding:8px 14px;background:rgba(255,255,255,0.03);border-bottom:1px solid rgba(255,255,255,0.05);font-size:8px;color:rgba(255,255,255,0.2);font-family:'DM Mono',monospace;text-transform:uppercase;letter-spacing:1.5px;}
.mt-row{display:grid;grid-template-columns:1fr 36px 48px 88px 44px;gap:4px;padding:9px 14px;border-bottom:1px solid rgba(255,255,255,0.03);align-items:center;transition:background 0.2s;}

/* Hero stats */
.hero-stats{background:linear-gradient(135deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02));border:1px solid rgba(255,255,255,0.08);border-top:2px solid var(--accent);border-radius:16px;padding:20px;margin-bottom:18px;}

/* Buttons */
.primary-btn{width:100%;background:var(--accent,#a78bfa);border:none;color:#000;font-family:'Noto Serif',serif;font-size:14px;font-weight:800;padding:13px;border-radius:12px;cursor:pointer;transition:all 0.2s;display:block;text-align:center;letter-spacing:0.3px;}
.primary-btn:hover{opacity:0.9;transform:translateY(-1px);box-shadow:0 8px 24px rgba(0,0,0,0.3);}

.ghost-btn{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.6);font-family:'DM Mono',monospace;font-size:11px;padding:8px 16px;border-radius:10px;cursor:pointer;transition:all 0.2s;white-space:nowrap;}
.ghost-btn:hover{border-color:rgba(255,255,255,0.25);color:#fff;}

.paid-all-btn{background:var(--accent,#a78bfa);border:none;color:#000;font-family:'DM Mono',monospace;font-size:11px;font-weight:700;padding:7px 14px;border-radius:20px;cursor:pointer;transition:all 0.2s;white-space:nowrap;}
.paid-all-btn:hover{opacity:0.9;transform:scale(1.03);}

.pay-btn{background:var(--accent,#a78bfa);border:none;color:#000;font-family:'DM Mono',monospace;font-size:10px;font-weight:700;padding:6px 12px;border-radius:8px;cursor:pointer;transition:all 0.2s;white-space:nowrap;}

.del-btn{background:none;border:none;color:rgba(255,255,255,0.15);cursor:pointer;font-size:10px;padding:0 3px;transition:color 0.2s;}
.del-btn:hover{color:#ef4444;}

input:focus,select:focus{border-color:rgba(255,255,255,0.3)!important;}
select{cursor:pointer;}

@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes slideUp{from{transform:translateY(24px);opacity:0}to{transform:translateY(0);opacity:1}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}
`;
