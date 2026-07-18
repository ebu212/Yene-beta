"use client";
import { useState } from "react";
import { supabase } from "../supabaseClient";
import { useRouter } from "next/navigation";

const SUBJECTS = [
  { name:"Math", icon:"➗" },
  { name:"English", icon:"📝" },
  { name:"Physics", icon:"⚛️" },
  { name:"Chemistry", icon:"🧪" },
  { name:"Biology", icon:"🧬" },
  { name:"History", icon:"📜" },
  { name:"Geography", icon:"🌍" },
  { name:"Amharic", icon:"🇪🇹" },
];

const GRADES = ["Grade 1","Grade 2","Grade 3","Grade 4","Grade 5","Grade 6","Grade 7","Grade 8","Grade 9","Grade 10","Grade 11","Grade 12"];

const SUB_CITIES = [
  "Addis Ketema","Akaky Kaliti","Arada","Bole","Gullele",
  "Kirkos","Kolfe Keranio","Lideta","Nifas Silk-Lafto","Yeka","Lemi Kura","Cherkos"
];

const ZONE_MAP = {
  "Arada": 1, "Kirkos": 1, "Lideta": 1, "Addis Ketema": 1,
  "Bole": 2, "Yeka": 2, "Kolfe Keranio": 2, "Gullele": 2, "Cherkos": 2,
  "Nifas Silk-Lafto": 3, "Akaky Kaliti": 3, "Lemi Kura": 3,
};

const ZONE_INFO = [
  { zone: 1, label: "Zone 1 — Central", desc: "Arada, Kirkos, Lideta, Addis Ketema", color: "#ECFDF5", border: "#6EE7B7", text: "#065F46" },
  { zone: 2, label: "Zone 2 — Mid-ring", desc: "Bole, Yeka, Kolfe Keranio, Gullele", color: "#FEF9C3", border: "#FDE047", text: "#713F12" },
  { zone: 3, label: "Zone 3 — Outer", desc: "Nifas Silk-Lafto, Akaky Kaliti, Lemi Kura", color: "#FFF1F2", border: "#FECDD3", text: "#9F1239" },
];

export default function TutorProfileSetup() {
  const [step, setStep] = useState(0);
  const [subjects, setSubjects] = useState([]);
  const [grades, setGrades] = useState([]);
  const [hourlyRate, setHourlyRate] = useState("");
  const [bio, setBio] = useState("");
  const [experience, setExperience] = useState("");
  const [education, setEducation] = useState("");
  const [subCity, setSubCity] = useState("");
  const [zone, setZone] = useState(null);
  const [referralCode, setReferralCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const totalSteps = 6; // 0=welcome, 1=subjects, 2=grades, 3=rate/bg, 4=location, 5=bio

  const toggleSubject = (s) => setSubjects(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  const toggleGrade = (g) => setGrades(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]);

  const handleSubCitySelect = (city) => {
    setSubCity(city);
    setZone(ZONE_MAP[city] || null);
  };

  const next = () => {
    setError("");
    if (step === 1 && subjects.length === 0) { setError("Please select at least one subject."); return; }
    if (step === 2 && grades.length === 0) { setError("Please select at least one grade level."); return; }
    if (step === 3 && (!hourlyRate || hourlyRate <= 0)) { setError("Please enter a valid hourly rate."); return; }
    if (step === 3 && (!education || !experience)) { setError("Please fill in all fields."); return; }
    if (step === 4 && !subCity) { setError("Please select your sub-city."); return; }
    if (step === 5 && bio.trim().length < 50) { setError("Bio must be at least 50 characters."); return; }
    if (step === 5) { handleSubmit(); return; }
    setStep(step + 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    const userId = localStorage.getItem("user_id");
    const myCode = "TUT" + userId.slice(0, 6).toUpperCase();
    const { error } = await supabase.from("tutor_profiles").insert([{
      user_id: userId,
      subjects,
      grade_levels: grades,
      hourly_rate: parseFloat(hourlyRate),
      bio: bio.trim(),
      sub_city: subCity,
      zone: zone,
      referral_code: myCode,
      referred_by: referralCode.trim() ? referralCode.trim().toUpperCase() : null,
    }]);

    if (error) { setError(error.message); setLoading(false); return; }

    if (referralCode.trim()) {
      const { data: validReferrer } = await supabase.from("tutor_profiles").select("id").eq("referral_code", referralCode.trim().toUpperCase()).maybeSingle();
      if (validReferrer) {
        await supabase.from("tutor_profiles").update({ rank_score: 5 }).eq("user_id", userId);
      }
    }

    setStep(6);
    setLoading(false);
  };

  const steps = [
    { title:"Welcome, Tutor!", subtitle:"Let's build your profile", icon:"👨‍🏫" },
    { title:"What do you teach?", subtitle:"Select your subjects", icon:"📚" },
    { title:"Which grades?", subtitle:"Select the grades you teach", icon:"🏫" },
    { title:"Your details", subtitle:"Rate and background", icon:"💼" },
    { title:"Where are you based?", subtitle:"Students will see your zone for transport fees", icon:"📍" },
    { title:"About you", subtitle:"Write a bio for students", icon:"✍️" },
  ];

  const displayTotal = totalSteps - 1; // steps 1–5

  return (
    <main style={{ minHeight:"100vh", background:"#0A2A20", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"24px", position:"relative", overflow:"hidden" }}>

      <style>{`
        @keyframes float1{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-18px) rotate(5deg)}}
        @keyframes float2{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
        @keyframes twinkle{0%,100%{opacity:0.3}50%{opacity:0.8}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes drift{0%{transform:translateY(0)}50%{transform:translateY(-14px)}100%{transform:translateY(0)}}
        .slide-in{animation:fadeUp 0.4s ease forwards;}
      `}</style>

      {/* Blobs */}
      <div style={{ position:"absolute",width:250,height:250,borderRadius:"50%",background:"rgba(255,255,255,0.07)",filter:"blur(35px)",top:-80,left:-60,animation:"drift 9s ease-in-out infinite",pointerEvents:"none" }}/>
      <div style={{ position:"absolute",width:180,height:180,borderRadius:"50%",background:"rgba(217,119,6,0.1)",filter:"blur(28px)",bottom:100,right:-50,animation:"drift 7s ease-in-out infinite reverse",pointerEvents:"none" }}/>
      <div style={{ position:"fixed",width:220,height:220,borderRadius:"50%",background:"#10b981",top:-60,left:-60,filter:"blur(60px)",opacity:0.18,pointerEvents:"none" }}/>
      <div style={{ position:"fixed",width:170,height:170,borderRadius:"50%",background:"#C9A25A",bottom:-60,right:-60,filter:"blur(60px)",opacity:0.16,pointerEvents:"none" }}/>

      <div style={{ position:"absolute",top:"6%",left:"4%",animation:"float1 5s ease-in-out infinite",opacity:0.2,pointerEvents:"none" }}>
        <svg width="36" height="44" viewBox="0 0 36 44" fill="none">
          <rect x="4" y="2" width="28" height="40" rx="4" fill="#F5ECD7"/>
          <rect x="4" y="2" width="6" height="40" rx="2" fill="#c0d4ba"/>
          <line x1="12" y1="12" x2="28" y2="12" stroke="#064E3B" strokeWidth="1.5"/>
          <line x1="12" y1="18" x2="28" y2="18" stroke="#064E3B" strokeWidth="1.5"/>
          <line x1="12" y1="24" x2="22" y2="24" stroke="#064E3B" strokeWidth="1.5"/>
        </svg>
      </div>
      <div style={{ position:"absolute",top:"10%",right:"5%",animation:"float2 4s ease-in-out infinite 1s",opacity:0.25,pointerEvents:"none" }}>
        <svg width="12" height="48" viewBox="0 0 12 48">
          <rect x="2" y="4" width="8" height="36" rx="2" fill="#D97706"/>
          <polygon points="2,40 10,40 6,48" fill="#F5ECD7"/>
        </svg>
      </div>
      <div style={{ position:"absolute",top:"35%",right:"3%",animation:"float1 7s ease-in-out infinite 2s",opacity:0.18,pointerEvents:"none" }}>
        <svg width="44" height="32" viewBox="0 0 44 32">
          <path d="M22 4 Q10 2 2 8 L2 28 Q10 22 22 24 Z" fill="#F5ECD7"/>
          <path d="M22 4 Q34 2 42 8 L42 28 Q34 22 22 24 Z" fill="#c0d4ba"/>
          <line x1="22" y1="4" x2="22" y2="24" stroke="#064E3B" strokeWidth="1.5"/>
        </svg>
      </div>
      {["8%,55%","90%,40%","50%,5%","85%,70%"].map((pos,i) => (
        <div key={i} style={{ position:"absolute",top:pos.split(",")[1],left:pos.split(",")[0],animation:`twinkle ${2+i*0.5}s ease-in-out infinite ${i*0.4}s`,fontSize:i%2===0?14:10,color:i%3===0?"#D97706":"rgba(255,255,255,0.6)",pointerEvents:"none" }}>★</div>
      ))}

      {/* Progress bar */}
      {step > 0 && step < 6 && (
        <div style={{ width:"100%",maxWidth:400,marginBottom:20 }}>
          <div style={{ display:"flex",justifyContent:"space-between",marginBottom:8 }}>
            <p style={{ color:"rgba(255,255,255,0.7)",fontSize:13,margin:0 }}>Step {step} of {displayTotal}</p>
            <p style={{ color:"rgba(255,255,255,0.7)",fontSize:13,margin:0 }}>{Math.round((step/displayTotal)*100)}%</p>
          </div>
          <div style={{ background:"rgba(255,255,255,0.2)",borderRadius:10,height:6,overflow:"hidden" }}>
            <div style={{ background:"#fff",height:"100%",width:`${(step/displayTotal)*100}%`,borderRadius:10,transition:"width 0.4s ease" }}/>
          </div>
        </div>
      )}

      {/* Step 0 — Welcome */}
      {step === 0 && (
        <div className="slide-in" style={{ width:"100%",maxWidth:400,textAlign:"center" }}>
          <div style={{ fontSize:80,marginBottom:20 }}>👨‍🏫</div>
          <h1 style={{ color:"#fff",fontSize:28,fontWeight:700,margin:"0 0 12px" }}>Welcome, Tutor!</h1>
          <p style={{ color:"rgba(255,255,255,0.8)",fontSize:15,margin:"0 0 32px",lineHeight:1.6 }}>Let's build your profile so students can find and book you easily.</p>
          <button onClick={() => setStep(1)} style={{ width:"100%",background:"#fff",color:"#064E3B",border:"none",borderRadius:14,padding:"16px",fontSize:16,fontWeight:700,cursor:"pointer",boxShadow:"0 4px 20px rgba(0,0,0,0.15)" }}>
            Build My Profile →
          </button>
        </div>
      )}

      {/* Steps 1–5 card */}
      {step > 0 && step < 6 && (
        <div className="slide-in" style={{ background:"linear-gradient(160deg, #0a3d2c 0%, #06231a 100%)",borderRadius:28,padding:"28px 24px",width:"100%",maxWidth:420,boxShadow:"0 30px 80px rgba(0,0,0,0.5)",position:"relative",overflow:"hidden" }}>
          <div style={{ position:"absolute",width:170,height:170,borderRadius:"50%",background:"#10b981",top:-50,left:-50,filter:"blur(50px)",opacity:0.25,pointerEvents:"none" }}/>
          <div style={{ position:"absolute",width:140,height:140,borderRadius:"50%",background:"#C9A25A",bottom:-40,right:-40,filter:"blur(50px)",opacity:0.2,pointerEvents:"none" }}/>

          <div style={{ textAlign:"center",marginBottom:20,position:"relative" }}>
            <div style={{ fontSize:44,marginBottom:10 }}>{steps[step].icon}</div>
            <h2 style={{ fontSize:20,fontWeight:700,color:"#fff",margin:"0 0 6px" }}>{steps[step].title}</h2>
            <p style={{ fontSize:13,color:"rgba(255,255,255,0.6)",margin:0 }}>{steps[step].subtitle}</p>
          </div>

          {error && <div style={{ color:"#FCA5A5",fontSize:13,marginBottom:16,background:"rgba(239,68,68,0.18)",border:"1px solid rgba(252,165,165,0.4)",padding:"10px 14px",borderRadius:10,position:"relative" }}>{error}</div>}

          {/* Step 1 — Subjects */}
          {step === 1 && (
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10 }}>
              {SUBJECTS.map(s => (
                <button key={s.name} onClick={() => toggleSubject(s.name)} style={{ padding:"16px 12px",borderRadius:14,border:`1.5px solid ${subjects.includes(s.name)?"#C9A25A":"rgba(255,255,255,0.2)"}`,background:subjects.includes(s.name)?"#C9A25A":"rgba(255,255,255,0.08)",color:"#fff",fontSize:13,cursor:"pointer",transition:"all 0.2s ease",display:"flex",flexDirection:"column",alignItems:"center",gap:8 }}>
                  <span style={{ fontSize:28 }}>{s.icon}</span>
                  <span style={{ fontWeight:500 }}>{s.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Step 2 — Grades */}
          {step === 2 && (
            <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
              {GRADES.map(g => (
                <button key={g} onClick={() => toggleGrade(g)} style={{ padding:"10px 14px",borderRadius:20,border:`1.5px solid ${grades.includes(g)?"#C9A25A":"rgba(255,255,255,0.2)"}`,background:grades.includes(g)?"#C9A25A":"rgba(255,255,255,0.08)",color:"#fff",fontSize:13,cursor:"pointer",transition:"all 0.2s ease" }}>{g}</button>
              ))}
            </div>
          )}

          {/* Step 3 — Rate + Background */}
          {step === 3 && (
            <div>
              <div style={{ display:"flex",alignItems:"center",border:"1px solid rgba(255,255,255,0.15)",borderRadius:10,padding:"12px 16px",marginBottom:14,gap:12,background:"rgba(255,255,255,0.92)" }}>
                <span style={{ fontSize:20 }}>💰</span>
                <input type="number" value={hourlyRate} onChange={e => { if(e.target.value>=0) setHourlyRate(e.target.value); }} onKeyDown={e => { if(["-","e","+"].includes(e.key)) e.preventDefault(); }} placeholder="Hourly rate (ETB)" min="0" style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#064E3B",fontWeight:600,background:"transparent" }}/>
              </div>
              <div style={{ display:"flex",alignItems:"center",border:"1px solid rgba(255,255,255,0.15)",borderRadius:10,padding:"12px 16px",marginBottom:14,gap:12,background:"rgba(255,255,255,0.92)" }}>
                <span style={{ fontSize:20 }}>🎓</span>
                <input type="text" value={education} onChange={e => setEducation(e.target.value)} placeholder="Your education (e.g. BSc Mathematics)" style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#064E3B",fontWeight:600,background:"transparent" }}/>
              </div>
              <div style={{ display:"flex",alignItems:"center",border:"1px solid rgba(255,255,255,0.15)",borderRadius:10,padding:"12px 16px",gap:12,background:"rgba(255,255,255,0.92)" }}>
                <span style={{ fontSize:20 }}>⏳</span>
                <input type="text" value={experience} onChange={e => setExperience(e.target.value)} placeholder="Years of teaching experience" style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#064E3B",fontWeight:600,background:"transparent" }}/>
              </div>
            </div>
          )}

          {/* Step 4 — Location / Zone */}
          {step === 4 && (
            <div>
              <div style={{ marginBottom:16 }}>
                {ZONE_INFO.map(z => (
                  <div key={z.zone} style={{ display:"flex",alignItems:"center",gap:10,padding:"8px 12px",borderRadius:10,background:z.color,border:`1px solid ${z.border}`,marginBottom:8 }}>
                    <span style={{ fontSize:18,fontWeight:700,color:z.text,minWidth:24,textAlign:"center" }}>{z.zone}</span>
                    <div>
                      <p style={{ fontSize:13,fontWeight:700,color:z.text,margin:0 }}>{z.label}</p>
                      <p style={{ fontSize:11,color:z.text,opacity:0.8,margin:0 }}>{z.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <p style={{ fontSize:11,color:"rgba(255,255,255,0.6)",margin:"0 0 10px",fontWeight:600,textTransform:"uppercase",letterSpacing:0.4 }}>Select your sub-city</p>
              <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
                {SUB_CITIES.map(city => {
                  const z = ZONE_MAP[city];
                  const zInfo = ZONE_INFO.find(zi => zi.zone === z);
                  const selected = subCity === city;
                  return (
                    <button key={city} onClick={() => handleSubCitySelect(city)}
                      style={{ padding:"9px 14px",borderRadius:20,border:`1.5px solid ${selected?"#C9A25A":"rgba(255,255,255,0.2)"}`,background:selected?"#C9A25A":"rgba(255,255,255,0.08)",color:"#fff",fontSize:13,cursor:"pointer",transition:"all 0.2s ease",display:"flex",alignItems:"center",gap:6 }}>
                      {!selected && zInfo && <span style={{ fontSize:10,fontWeight:700,background:zInfo.color,color:zInfo.text,borderRadius:4,padding:"1px 5px",border:`1px solid ${zInfo.border}` }}>Z{z}</span>}
                      {city}
                    </button>
                  );
                })}
              </div>

              {subCity && zone && (
                <div style={{ marginTop:16,background:"#ECFDF5",borderRadius:12,padding:"12px 16px",border:"1px solid #6EE7B7" }}>
                  <p style={{ fontSize:13,fontWeight:700,color:"#065F46",margin:"0 0 4px" }}>✅ {subCity} — Zone {zone}</p>
                  <p style={{ fontSize:12,color:"#065F46",margin:0,opacity:0.8 }}>Students from the same zone pay 50 ETB transport · 1 zone apart 100 ETB · 2 zones 150 ETB</p>
                </div>
              )}
            </div>
          )}

          {/* Step 5 — Bio */}
          {step === 5 && (
            <div>
              <textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell students about yourself — your teaching style, experience, and why you love teaching..." rows={6} style={{ width:"100%",border:"1px solid rgba(255,255,255,0.15)",borderRadius:10,padding:"14px",fontSize:14,color:"#111",outline:"none",resize:"none",boxSizing:"border-box",lineHeight:1.6,background:"rgba(255,255,255,0.92)" }}/>
              <div style={{ display:"flex",justifyContent:"space-between",marginTop:8 }}>
                <p style={{ fontSize:12,color:bio.length<50?"#FCA5A5":"rgba(255,255,255,0.5)",margin:0 }}>{bio.length} / 50 minimum characters</p>
                {bio.length >= 50 && <p style={{ fontSize:12,color:"#6EE7B7",margin:0 }}>✓ Good to go</p>}
              </div>
              <div style={{ marginTop:16 }}>
                <p style={{ fontSize:11,color:"rgba(255,255,255,0.6)",margin:"0 0 6px",fontWeight:600,textTransform:"uppercase",letterSpacing:0.4 }}>Referral code (optional)</p>
                <input type="text" value={referralCode} onChange={e=>setReferralCode(e.target.value)} placeholder="e.g. TUTAB12CD"
                  style={{ width:"100%",border:"1px solid rgba(255,255,255,0.15)",borderRadius:10,padding:"12px 14px",fontSize:14,color:"#064E3B",fontWeight:600,outline:"none",boxSizing:"border-box",background:"rgba(255,255,255,0.92)" }}/>
              </div>
            </div>
          )}

          <div style={{ display:"flex",gap:10,marginTop:24 }}>
            {step > 1 && (
              <button onClick={() => { setStep(step-1); setError(""); }} style={{ flex:1,background:"rgba(255,255,255,0.1)",color:"rgba(255,255,255,0.75)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:12,padding:"14px",fontSize:15,fontWeight:500,cursor:"pointer" }}>← Back</button>
            )}
            <button onClick={next} disabled={loading} style={{ flex:2,background:"#C9A25A",color:"#fff",border:"none",borderRadius:12,padding:"14px",fontSize:15,fontWeight:700,cursor:"pointer",opacity:loading?0.7:1,boxShadow:"0 4px 14px rgba(217,119,6,0.4)" }}>
              {loading ? "Saving..." : step === 5 ? "Finish ✓" : "Next →"}
            </button>
          </div>
        </div>
      )}

      {/* Step 6 — Done */}
      {step === 6 && (
        <div className="slide-in" style={{ width:"100%",maxWidth:400,textAlign:"center" }}>
          <div style={{ fontSize:80,marginBottom:20 }}>🎉</div>
          <h1 style={{ color:"#fff",fontSize:28,fontWeight:700,margin:"0 0 12px" }}>Profile Ready!</h1>
          <p style={{ color:"rgba(255,255,255,0.8)",fontSize:15,margin:"0 0 32px",lineHeight:1.6 }}>Your tutor profile is live. Students can now find and book you!</p>
          <button onClick={() => router.push("/tutor-dashboard")} style={{ width:"100%",background:"#fff",color:"#064E3B",border:"none",borderRadius:14,padding:"16px",fontSize:16,fontWeight:700,cursor:"pointer",boxShadow:"0 4px 20px rgba(0,0,0,0.15)",marginBottom:12 }}>
            Go to My Dashboard →
          </button>
        </div>
      )}

    </main>
  );
}