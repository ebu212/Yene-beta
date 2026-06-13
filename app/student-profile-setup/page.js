"use client";
import { useState } from "react";
import { supabase } from "../supabaseClient";
import { useRouter } from "next/navigation";

const GRADES = ["Grade 1","Grade 2","Grade 3","Grade 4","Grade 5","Grade 6","Grade 7","Grade 8","Grade 9","Grade 10","Grade 11","Grade 12"];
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

export default function StudentProfileSetup() {
  const [step, setStep] = useState(0);
  const [gradeLevel, setGradeLevel] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [age, setAge] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [parentName, setParentName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const totalSteps = 5;

  const toggleSubject = (s) => setSubjects(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);

  const next = () => {
    setError("");
    if (step === 1 && !gradeLevel) { setError("Please select your grade level."); return; }
    if (step === 2 && subjects.length === 0) { setError("Please select at least one subject."); return; }
    if (step === 3 && (!age || !schoolName)) { setError("Please fill in all fields."); return; }
    if (step === 3 && (isNaN(age) || age < 5 || age > 25)) { setError("Please enter a valid age between 5 and 25."); return; }
    if (step === 4 && (!parentName || !parentPhone)) { setError("Please fill in parent/guardian details."); return; }
    if (step === 4 && parentPhone.length !== 10) { setError("Parent phone must be exactly 10 digits."); return; }
    if (step === 4) { handleSubmit(); return; }
    setStep(step + 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    const userId = localStorage.getItem("user_id");
    const { error } = await supabase.from("students").update({
      grade_level: gradeLevel,
      subjects,
      age: parseInt(age),
      school_name: schoolName,
      parent_name: parentName,
      parent_phone: parentPhone,
    }).eq("user_id", userId);

    if (error) { setError(error.message); setLoading(false); return; }
    setStep(5);
    setLoading(false);
  };

  const steps = [
    { title:"Welcome!", subtitle:"Let's set up your profile", icon:"🎓" },
    { title:"What grade are you in?", subtitle:"Select your current grade level", icon:"📚" },
    { title:"What subjects do you need?", subtitle:"Select all that apply", icon:"✏️" },
    { title:"Tell us about yourself", subtitle:"Just a few details", icon:"👤" },
    { title:"Parent / Guardian", subtitle:"We'll keep them informed", icon:"👨‍👩‍👧" },
  ];

  return (
    <main style={{ minHeight:"100vh", background:"linear-gradient(160deg, #0a6648 0%, #c8d9c2 100%)", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"24px", position:"relative", overflow:"hidden" }}>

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

      {/* Floating books */}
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
      {["8%,55%","90%,40%","50%,5%","85%,70%"].map((pos,i) => (
        <div key={i} style={{ position:"absolute",top:pos.split(",")[1],left:pos.split(",")[0],animation:`twinkle ${2+i*0.5}s ease-in-out infinite ${i*0.4}s`,fontSize:i%2===0?14:10,color:i%3===0?"#D97706":"rgba(255,255,255,0.6)",pointerEvents:"none" }}>★</div>
      ))}

      {/* Progress bar */}
      {step < 5 && (
        <div style={{ width:"100%",maxWidth:400,marginBottom:20 }}>
          <div style={{ display:"flex",justifyContent:"space-between",marginBottom:8 }}>
            <p style={{ color:"rgba(255,255,255,0.7)",fontSize:13,margin:0 }}>Step {step + 1} of {totalSteps}</p>
            <p style={{ color:"rgba(255,255,255,0.7)",fontSize:13,margin:0 }}>{Math.round(((step+1)/totalSteps)*100)}%</p>
          </div>
          <div style={{ background:"rgba(255,255,255,0.2)",borderRadius:10,height:6,overflow:"hidden" }}>
            <div style={{ background:"#fff",height:"100%",width:`${((step+1)/totalSteps)*100}%`,borderRadius:10,transition:"width 0.4s ease" }}/>
          </div>
        </div>
      )}

      {/* Step 0 — Welcome */}
      {step === 0 && (
        <div className="slide-in" style={{ width:"100%",maxWidth:400,textAlign:"center" }}>
          <div style={{ fontSize:80,marginBottom:20 }}>🎓</div>
          <h1 style={{ color:"#fff",fontSize:28,fontWeight:700,margin:"0 0 12px" }}>Welcome!</h1>
          <p style={{ color:"rgba(255,255,255,0.8)",fontSize:15,margin:"0 0 32px",lineHeight:1.6 }}>Let's set up your student profile so we can find the perfect tutor for you.</p>
          <button onClick={() => setStep(1)} style={{ width:"100%",background:"#fff",color:"#064E3B",border:"none",borderRadius:14,padding:"16px",fontSize:16,fontWeight:700,cursor:"pointer",boxShadow:"0 4px 20px rgba(0,0,0,0.15)" }}>
            Let's Go →
          </button>
        </div>
      )}

      {/* Card for steps 1-4 */}
      {step > 0 && step < 5 && (
        <div className="slide-in" style={{ background:"#fff",borderRadius:20,padding:"28px 24px",width:"100%",maxWidth:400,boxShadow:"0 8px 32px rgba(0,0,0,0.12)" }}>

          <div style={{ textAlign:"center",marginBottom:20 }}>
            <div style={{ fontSize:44,marginBottom:10 }}>{steps[step].icon}</div>
            <h2 style={{ fontSize:20,fontWeight:700,color:"#064E3B",margin:"0 0 6px" }}>{steps[step].title}</h2>
            <p style={{ fontSize:13,color:"#888",margin:0 }}>{steps[step].subtitle}</p>
          </div>

          {error && <p style={{ color:"#dc2626",fontSize:13,marginBottom:16,background:"#fef2f2",padding:"10px 14px",borderRadius:10 }}>{error}</p>}

          {/* Step 1 — Grade */}
          {step === 1 && (
            <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
              {GRADES.map(g => (
                <button key={g} onClick={() => setGradeLevel(g)} style={{ padding:"10px 14px",borderRadius:20,border:`1.5px solid ${gradeLevel===g?"#064E3B":"#e5e7eb"}`,background:gradeLevel===g?"#064E3B":"#fff",color:gradeLevel===g?"#fff":"#444",fontSize:13,cursor:"pointer",transition:"all 0.2s ease" }}>{g}</button>
              ))}
            </div>
          )}

          {/* Step 2 — Subjects */}
          {step === 2 && (
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10 }}>
              {SUBJECTS.map(s => (
                <button key={s.name} onClick={() => toggleSubject(s.name)} style={{ padding:"16px 12px",borderRadius:14,border:`1.5px solid ${subjects.includes(s.name)?"#064E3B":"#e5e7eb"}`,background:subjects.includes(s.name)?"#064E3B":"#fafafa",color:subjects.includes(s.name)?"#fff":"#444",fontSize:13,cursor:"pointer",transition:"all 0.2s ease",display:"flex",flexDirection:"column",alignItems:"center",gap:8 }}>
                  <span style={{ fontSize:28 }}>{s.icon}</span>
                  <span style={{ fontWeight:500 }}>{s.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Step 3 — Info */}
          {step === 3 && (
            <div>
              <div style={{ display:"flex",alignItems:"center",border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 16px",marginBottom:14,gap:12 }}>
                <span style={{ fontSize:20 }}>🎂</span>
                <input type="number" value={age} onChange={e => { if(e.target.value>=0) setAge(e.target.value); }} onKeyDown={e => { if(["-","e","+"].includes(e.key)) e.preventDefault(); }} placeholder="Your age" min="5" max="25" style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#111" }}/>
              </div>
              <div style={{ display:"flex",alignItems:"center",border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 16px",marginBottom:14,gap:12 }}>
                <span style={{ fontSize:20 }}>🏫</span>
                <input type="text" value={schoolName} onChange={e => setSchoolName(e.target.value)} placeholder="School name" style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#111" }}/>
              </div>
              <div style={{ display:"flex",alignItems:"center",border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 16px",gap:12 }}>
                <span style={{ fontSize:20 }}>📝</span>
                <input type="text" value={note} onChange={e => setNote(e.target.value)} placeholder="Note for tutors (optional)" style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#111" }}/>
              </div>
            </div>
          )}

          {/* Step 4 — Parent */}
          {step === 4 && (
            <div>
              <div style={{ display:"flex",alignItems:"center",border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 16px",marginBottom:14,gap:12 }}>
                <span style={{ fontSize:20 }}>👨‍👩‍👧</span>
                <input type="text" value={parentName} onChange={e => setParentName(e.target.value)} placeholder="Parent / Guardian full name" style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#111" }}/>
              </div>
              <div style={{ display:"flex",alignItems:"center",border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 16px",gap:12 }}>
                <span style={{ fontSize:20 }}>📱</span>
                <input type="tel" value={parentPhone} onChange={e => setParentPhone(e.target.value.replace(/[^0-9]/g,""))} placeholder="Parent / Guardian phone" maxLength={10} style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#111" }}/>
              </div>
            </div>
          )}

          <div style={{ display:"flex",gap:10,marginTop:24 }}>
            {step > 1 && (
              <button onClick={() => { setStep(step-1); setError(""); }} style={{ flex:1,background:"#f5f5f5",color:"#444",border:"none",borderRadius:12,padding:"14px",fontSize:15,fontWeight:500,cursor:"pointer" }}>← Back</button>
            )}
            <button onClick={next} disabled={loading} style={{ flex:2,background:"#064E3B",color:"#fff",border:"none",borderRadius:12,padding:"14px",fontSize:15,fontWeight:700,cursor:"pointer",opacity:loading?0.7:1 }}>
              {loading ? "Saving..." : step === 4 ? "Finish ✓" : "Next →"}
            </button>
          </div>
        </div>
      )}

      {/* Step 5 — Done */}
      {step === 5 && (
        <div className="slide-in" style={{ width:"100%",maxWidth:400,textAlign:"center" }}>
          <div style={{ fontSize:80,marginBottom:20 }}>🎉</div>
          <h1 style={{ color:"#fff",fontSize:28,fontWeight:700,margin:"0 0 12px" }}>You're all set!</h1>
          <p style={{ color:"rgba(255,255,255,0.8)",fontSize:15,margin:"0 0 32px",lineHeight:1.6 }}>Your profile is ready. Time to find your perfect tutor!</p>
          <button onClick={() => router.push("/student-dashboard")} style={{ width:"100%",background:"#fff",color:"#064E3B",border:"none",borderRadius:14,padding:"16px",fontSize:16,fontWeight:700,cursor:"pointer",boxShadow:"0 4px 20px rgba(0,0,0,0.15)",marginBottom:12 }}>
            🔍 Find a Tutor
          </button>
        </div>
      )}

    </main>
  );
}