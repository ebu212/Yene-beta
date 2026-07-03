"use client";
import { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import { useRouter } from "next/navigation";
import ChatWindow from "../ChatWindow";
import NotificationBell from "../NotificationBell";

const SUBJECTS = [
  { name:"All", icon:"◈" },
  { name:"Math", icon:"∑" },
  { name:"English", icon:"Aa" },
  { name:"Physics", icon:"φ" },
  { name:"Chemistry", icon:"⌬" },
  { name:"Biology", icon:"✦" },
  { name:"History", icon:"◷" },
  { name:"Geography", icon:"◉" },
  { name:"Amharic", icon:"ሀ" },
];

const ALL_SUBJECTS = ["Math","English","Physics","Chemistry","Biology","History","Geography","Amharic"];
const GRADES = ["Grade 1","Grade 2","Grade 3","Grade 4","Grade 5","Grade 6","Grade 7","Grade 8","Grade 9","Grade 10","Grade 11","Grade 12"];
const SUB_CITIES = ["Addis Ketema","Akaky Kaliti","Arada","Bole","Gullele","Kirkos","Kolfe Keranio","Lideta","Nifas Silk-Lafto","Yeka","Lemi Kura","Cherkos"];
const ZONE_MAP = { "Arada":1,"Kirkos":1,"Lideta":1,"Addis Ketema":1,"Bole":2,"Yeka":2,"Kolfe Keranio":2,"Gullele":2,"Cherkos":2,"Nifas Silk-Lafto":3,"Akaky Kaliti":3,"Lemi Kura":3 };
const DAYS_PER_WEEK_OPTIONS = [1,2,3,4,5];

const STATUS_CONFIG = {
  pending:   { label:"Pending",   bg:"#FFF8EC", color:"#B45309", dot:"#F59E0B" },
  confirmed: { label:"Confirmed", bg:"#ECFDF5", color:"#065F46", dot:"#10B981" },
  completed: { label:"Done",      bg:"#F0F9FF", color:"#0369A1", dot:"#38BCD8" },
  cancelled: { label:"Declined",  bg:"#FFF1F2", color:"#9F1239", dot:"#F43F5E" },
};

function Avatar({ name, size=44, fontSize=16 }) {
  const initials = name?.split(" ").slice(0,2).map(w=>w[0]).join("")??"?";
  const hue = name ? [...name].reduce((a,c)=>a+c.charCodeAt(0),0)%360 : 160;
  return (
    <div style={{ width:size,height:size,borderRadius:"50%",background:`hsl(${hue},45%,30%)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize,fontWeight:700,color:"#fff",letterSpacing:0.5,flexShrink:0,userSelect:"none" }}>
      {initials}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div style={{ background:"#fff",borderRadius:16,padding:20,marginBottom:12 }}>
      {[80,55,100,40].map((w,i)=>(
        <div key={i} style={{ height:12,width:`${w}%`,background:"#f3f4f6",borderRadius:6,marginBottom:10,animation:"shimmer 1.4s ease-in-out infinite" }}/>
      ))}
    </div>
  );
}

function StarRating({ score }) {
  return (
    <span style={{ display:"inline-flex",gap:1 }}>
      {[1,2,3,4,5].map(i=>(
        <span key={i} style={{ color:i<=score?"#F59E0B":"#E5E7EB",fontSize:11 }}>★</span>
      ))}
    </span>
  );
}

// ─── Wizard-style Post a Job Modal ──────────────────────────────────────────
function PostJobModal({ student, onClose, onPosted }) {
  const [step, setStep] = useState(0); // 0=subject, 1=grade, 2=schedule, 3=budget, 4=notes
  const [subject, setSubject] = useState("");
  const [grade, setGrade] = useState("");
  const [daysPerWeek, setDaysPerWeek] = useState(2);
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const TOTAL = 5;

  const stepInfo = [
    { icon:"📚", title:"What subject do you need?", subtitle:"Choose one subject for this request" },
    { icon:"🎓", title:"What grade level?", subtitle:"Select your current grade" },
    { icon:"📅", title:"How many days per week?", subtitle:"How often do you want sessions?" },
    { icon:"💰", title:"What's your monthly budget?", subtitle:"Set a range tutors can bid on" },
    { icon:"📝", title:"Anything else to add?", subtitle:"Help tutors understand what you need (optional)" },
  ];

  const next = () => {
    setError("");
    if (step === 0 && !subject) { setError("Please select a subject."); return; }
    if (step === 1 && !grade) { setError("Please select a grade."); return; }
    if (step === 3 && (!budgetMin || !budgetMax)) { setError("Please enter a budget range."); return; }
    if (step === 3 && parseInt(budgetMin) > parseInt(budgetMax)) { setError("Min budget can't exceed max budget."); return; }
    if (step === 4) { handlePost(); return; }
    setStep(s => s + 1);
  };

  const handlePost = async () => {
    setLoading(true);
    setError("");
    const { error: err } = await supabase.from("job_posts").insert([{
      student_id: student?.id,
      subject,
      grade_level: grade,
      sub_city: student?.sub_city,
      zone: student?.zone,
      days_per_week: daysPerWeek,
      budget_min: parseInt(budgetMin),
      budget_max: parseInt(budgetMax),
      notes: notes.trim(),
      status: "open",
    }]);
    if (err) { setError(err.message); setLoading(false); return; }
    setLoading(false);
    onPosted();
  };

  return (
    <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:16 }}>
      <div style={{ background:"linear-gradient(160deg,#0a6648 0%,#c8d9c2 100%)",borderRadius:24,padding:"28px 20px",width:"100%",maxWidth:420,position:"relative" }}>
        <style>{`@keyframes fadeUp2{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}.wiz-in{animation:fadeUp2 0.35s ease both;}`}</style>

        {/* Close */}
        <button onClick={onClose} style={{ position:"absolute",top:16,right:18,background:"rgba(255,255,255,0.2)",border:"none",borderRadius:"50%",width:32,height:32,fontSize:16,color:"#fff",cursor:"pointer" }}>✕</button>

        {/* Progress */}
        <div style={{ marginBottom:18 }}>
          <div style={{ display:"flex",justifyContent:"space-between",marginBottom:6 }}>
            <p style={{ color:"rgba(255,255,255,0.65)",fontSize:12,margin:0 }}>Step {step+1} of {TOTAL}</p>
            <p style={{ color:"rgba(255,255,255,0.65)",fontSize:12,margin:0 }}>{Math.round(((step+1)/TOTAL)*100)}%</p>
          </div>
          <div style={{ background:"rgba(255,255,255,0.2)",borderRadius:10,height:5,overflow:"hidden" }}>
            <div style={{ background:"#fff",height:"100%",width:`${((step+1)/TOTAL)*100}%`,borderRadius:10,transition:"width 0.4s ease" }}/>
          </div>
        </div>

        {/* Card */}
        <div className="wiz-in" style={{ background:"#fff",borderRadius:18,padding:"22px 18px" }}>
          <div style={{ textAlign:"center",marginBottom:18 }}>
            <div style={{ fontSize:40,marginBottom:8 }}>{stepInfo[step].icon}</div>
            <h3 style={{ fontSize:17,fontWeight:700,color:"#064E3B",margin:"0 0 4px" }}>{stepInfo[step].title}</h3>
            <p style={{ fontSize:12,color:"#888",margin:0 }}>{stepInfo[step].subtitle}</p>
          </div>

          {error && <div style={{ background:"#fef2f2",borderRadius:10,padding:"10px 14px",marginBottom:12,color:"#dc2626",fontSize:13 }}>{error}</div>}

          {/* Step 0 — Subject */}
          {step === 0 && (
            <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
              {ALL_SUBJECTS.map(s=>(
                <button key={s} onClick={()=>setSubject(s)}
                  style={{ padding:"10px 16px",borderRadius:20,border:`1.5px solid ${subject===s?"#064E3B":"#e5e7eb"}`,background:subject===s?"#064E3B":"#fafafa",color:subject===s?"#fff":"#444",fontSize:13,cursor:"pointer",transition:"all 0.2s" }}>
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Step 1 — Grade */}
          {step === 1 && (
            <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
              {GRADES.map(g=>(
                <button key={g} onClick={()=>setGrade(g)}
                  style={{ padding:"9px 14px",borderRadius:20,border:`1.5px solid ${grade===g?"#064E3B":"#e5e7eb"}`,background:grade===g?"#064E3B":"#fafafa",color:grade===g?"#fff":"#444",fontSize:13,cursor:"pointer",transition:"all 0.2s" }}>
                  {g}
                </button>
              ))}
            </div>
          )}

          {/* Step 2 — Days */}
          {step === 2 && (
            <div>
              <div style={{ display:"flex",gap:10 }}>
                {DAYS_PER_WEEK_OPTIONS.map(d=>(
                  <button key={d} onClick={()=>setDaysPerWeek(d)}
                    style={{ flex:1,padding:"16px 8px",borderRadius:14,border:`2px solid ${daysPerWeek===d?"#064E3B":"#e5e7eb"}`,background:daysPerWeek===d?"#064E3B":"#fafafa",color:daysPerWeek===d?"#fff":"#444",fontSize:15,fontWeight:700,cursor:"pointer",transition:"all 0.2s" }}>
                    {d}x
                  </button>
                ))}
              </div>
              <p style={{ fontSize:12,color:"#888",margin:"12px 0 0",textAlign:"center" }}>
                {daysPerWeek}x/week = ~{daysPerWeek*4} sessions/month
              </p>
            </div>
          )}

          {/* Step 3 — Budget */}
          {step === 3 && (
            <div>
              {student?.sub_city && (
                <div style={{ background:"#F0FDF4",borderRadius:10,padding:"10px 14px",marginBottom:14,display:"flex",gap:8,alignItems:"center" }}>
                  <span>📍</span>
                  <p style={{ fontSize:12,color:"#065F46",margin:0 }}>Your location: <strong>{student.sub_city}</strong> (Zone {student.zone}) — tutors nearby get highlighted</p>
                </div>
              )}
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10 }}>
                <div style={{ border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 14px" }}>
                  <p style={{ fontSize:11,color:"#888",margin:"0 0 4px",textTransform:"uppercase",letterSpacing:0.4 }}>Min (ETB)</p>
                  <input type="number" value={budgetMin} onChange={e=>setBudgetMin(e.target.value)} onKeyDown={e=>["-","e","+"].includes(e.key)&&e.preventDefault()} placeholder="e.g. 2000" min="0"
                    style={{ border:"none",outline:"none",fontSize:16,fontWeight:600,color:"#064E3B",width:"100%",background:"transparent" }}/>
                </div>
                <div style={{ border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 14px" }}>
                  <p style={{ fontSize:11,color:"#888",margin:"0 0 4px",textTransform:"uppercase",letterSpacing:0.4 }}>Max (ETB)</p>
                  <input type="number" value={budgetMax} onChange={e=>setBudgetMax(e.target.value)} onKeyDown={e=>["-","e","+"].includes(e.key)&&e.preventDefault()} placeholder="e.g. 4000" min="0"
                    style={{ border:"none",outline:"none",fontSize:16,fontWeight:600,color:"#064E3B",width:"100%",background:"transparent" }}/>
                </div>
              </div>
            </div>
          )}

          {/* Step 4 — Notes */}
          {step === 4 && (
            <div>
              <textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="e.g. Looking for someone patient with slow learners, available evenings, can teach in Amharic..." rows={5}
                style={{ width:"100%",border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 14px",fontSize:14,color:"#111",outline:"none",resize:"none",boxSizing:"border-box",lineHeight:1.6 }}/>
              <div style={{ background:"#F0FDF4",borderRadius:10,padding:"10px 14px",marginTop:12 }}>
                <p style={{ fontSize:12,fontWeight:700,color:"#064E3B",margin:"0 0 4px" }}>Your request summary</p>
                <p style={{ fontSize:12,color:"#555",margin:0 }}>{subject} · {grade} · {daysPerWeek}x/week · {budgetMin && budgetMax ? `${parseInt(budgetMin).toLocaleString()}–${parseInt(budgetMax).toLocaleString()} ETB/mo` : "Budget not set"}</p>
              </div>
            </div>
          )}

          <div style={{ display:"flex",gap:10,marginTop:20 }}>
            {step > 0 && (
              <button onClick={()=>{setStep(s=>s-1);setError("");}}
                style={{ flex:1,background:"#f5f5f5",color:"#444",border:"none",borderRadius:12,padding:"13px",fontSize:14,fontWeight:500,cursor:"pointer" }}>
                ← Back
              </button>
            )}
            <button onClick={next} disabled={loading}
              style={{ flex:2,background:loading?"#aaa":"#064E3B",color:"#fff",border:"none",borderRadius:12,padding:"13px",fontSize:15,fontWeight:700,cursor:loading?"not-allowed":"pointer" }}>
              {loading?"Posting…":step===4?"📢 Post Request":"Next →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Edit Profile Modal ──────────────────────────────────────────────────────
function EditProfileModal({ student, user, onClose, onSaved }) {
  const [step, setStep] = useState(0); // 0=personal, 1=school, 2=subjects, 3=location, 4=parent
  const [age, setAge] = useState(student?.age?.toString()||"");
  const [schoolName, setSchoolName] = useState(student?.school_name||"");
  const [gradeLevel, setGradeLevel] = useState(student?.grade_level||"");
  const [subjects, setSubjects] = useState(student?.subjects||[]);
  const [subCity, setSubCity] = useState(student?.sub_city||"");
  const [zone, setZone] = useState(student?.zone||null);
  const [parentName, setParentName] = useState(student?.parent_name||"");
  const [parentPhone, setParentPhone] = useState(student?.parent_phone||"");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const ZONE_INFO = [
    { zone:1,label:"Zone 1 — Central",desc:"Arada, Kirkos, Lideta, Addis Ketema",color:"#ECFDF5",border:"#6EE7B7",text:"#065F46" },
    { zone:2,label:"Zone 2 — Mid-ring",desc:"Bole, Yeka, Kolfe Keranio, Gullele",color:"#FEF9C3",border:"#FDE047",text:"#713F12" },
    { zone:3,label:"Zone 3 — Outer",desc:"Nifas Silk-Lafto, Akaky Kaliti, Lemi Kura",color:"#FFF1F2",border:"#FECDD3",text:"#9F1239" },
  ];

  const TOTAL = 5;
  const stepInfo = [
    { icon:"👤",title:"Personal Info",subtitle:"Update your age and school" },
    { icon:"🎓",title:"Grade Level",subtitle:"What grade are you in now?" },
    { icon:"📚",title:"Your Subjects",subtitle:"What do you need help with?" },
    { icon:"📍",title:"Your Location",subtitle:"For transport fee calculations" },
    { icon:"👨‍👩‍👧",title:"Parent / Guardian",subtitle:"Keep their details up to date" },
  ];

  const toggleSubject = (s) => setSubjects(prev=>prev.includes(s)?prev.filter(x=>x!==s):[...prev,s]);

  const next = () => {
    setError("");
    if (step === 0 && (!age || !schoolName)) { setError("Please fill in all fields."); return; }
    if (step === 0 && (isNaN(age)||age<5||age>25)) { setError("Please enter a valid age (5–25)."); return; }
    if (step === 1 && !gradeLevel) { setError("Please select your grade level."); return; }
    if (step === 2 && subjects.length===0) { setError("Please select at least one subject."); return; }
    if (step === 3 && !subCity) { setError("Please select your sub-city."); return; }
    if (step === 4 && (!parentName||!parentPhone)) { setError("Please fill in parent details."); return; }
    if (step === 4 && parentPhone.length!==10) { setError("Parent phone must be 10 digits."); return; }
    if (step === 4) { handleSave(); return; }
    setStep(s=>s+1);
  };

  const handleSave = async () => {
    setLoading(true);
    const userId = localStorage.getItem("user_id");
    const { error: err } = await supabase.from("students").update({
      age: parseInt(age),
      school_name: schoolName,
      grade_level: gradeLevel,
      subjects,
      sub_city: subCity,
      zone,
      parent_name: parentName,
      parent_phone: parentPhone,
    }).eq("user_id", userId);
    if (err) { setError(err.message); setLoading(false); return; }
    setLoading(false);
    onSaved({ age:parseInt(age),school_name:schoolName,grade_level:gradeLevel,subjects,sub_city:subCity,zone,parent_name:parentName,parent_phone:parentPhone });
  };

  return (
    <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:16 }}>
      <div style={{ background:"linear-gradient(160deg,#0a6648 0%,#c8d9c2 100%)",borderRadius:24,padding:"28px 20px",width:"100%",maxWidth:420,maxHeight:"90vh",overflowY:"auto" }}>
        <style>{`@keyframes fadeUp3{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}.ep-in{animation:fadeUp3 0.35s ease both;}`}</style>
        <button onClick={onClose} style={{ position:"absolute",top:16,right:18,background:"rgba(255,255,255,0.2)",border:"none",borderRadius:"50%",width:32,height:32,fontSize:16,color:"#fff",cursor:"pointer",zIndex:1 }}>✕</button>

        <div style={{ marginBottom:18 }}>
          <div style={{ display:"flex",justifyContent:"space-between",marginBottom:6 }}>
            <p style={{ color:"rgba(255,255,255,0.65)",fontSize:12,margin:0 }}>Step {step+1} of {TOTAL}</p>
            <p style={{ color:"rgba(255,255,255,0.65)",fontSize:12,margin:0 }}>{Math.round(((step+1)/TOTAL)*100)}%</p>
          </div>
          <div style={{ background:"rgba(255,255,255,0.2)",borderRadius:10,height:5,overflow:"hidden" }}>
            <div style={{ background:"#fff",height:"100%",width:`${((step+1)/TOTAL)*100}%`,borderRadius:10,transition:"width 0.4s ease" }}/>
          </div>
        </div>

        <div className="ep-in" style={{ background:"#fff",borderRadius:18,padding:"22px 18px" }}>
          <div style={{ textAlign:"center",marginBottom:18 }}>
            <div style={{ fontSize:38,marginBottom:8 }}>{stepInfo[step].icon}</div>
            <h3 style={{ fontSize:17,fontWeight:700,color:"#064E3B",margin:"0 0 4px" }}>{stepInfo[step].title}</h3>
            <p style={{ fontSize:12,color:"#888",margin:0 }}>{stepInfo[step].subtitle}</p>
          </div>

          {error && <div style={{ background:"#fef2f2",borderRadius:10,padding:"10px 14px",marginBottom:12,color:"#dc2626",fontSize:13 }}>{error}</div>}

          {step === 0 && (
            <div>
              <div style={{ display:"flex",alignItems:"center",border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 14px",marginBottom:12,gap:10 }}>
                <span style={{ fontSize:18 }}>🎂</span>
                <input type="number" value={age} onChange={e=>setAge(e.target.value)} onKeyDown={e=>["-","e","+"].includes(e.key)&&e.preventDefault()} placeholder="Your age" min="5" max="25"
                  style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#111" }}/>
              </div>
              <div style={{ display:"flex",alignItems:"center",border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 14px",gap:10 }}>
                <span style={{ fontSize:18 }}>🏫</span>
                <input type="text" value={schoolName} onChange={e=>setSchoolName(e.target.value)} placeholder="School name"
                  style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#111" }}/>
              </div>
            </div>
          )}

          {step === 1 && (
            <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
              {GRADES.map(g=>(
                <button key={g} onClick={()=>setGradeLevel(g)}
                  style={{ padding:"9px 14px",borderRadius:20,border:`1.5px solid ${gradeLevel===g?"#064E3B":"#e5e7eb"}`,background:gradeLevel===g?"#064E3B":"#fff",color:gradeLevel===g?"#fff":"#444",fontSize:13,cursor:"pointer",transition:"all 0.2s" }}>
                  {g}
                </button>
              ))}
            </div>
          )}

          {step === 2 && (
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10 }}>
              {ALL_SUBJECTS.map(s=>(
                <button key={s} onClick={()=>toggleSubject(s)}
                  style={{ padding:"14px 12px",borderRadius:14,border:`1.5px solid ${subjects.includes(s)?"#064E3B":"#e5e7eb"}`,background:subjects.includes(s)?"#064E3B":"#fafafa",color:subjects.includes(s)?"#fff":"#444",fontSize:13,cursor:"pointer",transition:"all 0.2s" }}>
                  {s}
                </button>
              ))}
            </div>
          )}

          {step === 3 && (
            <div>
              {ZONE_INFO.map(z=>(
                <div key={z.zone} style={{ display:"flex",gap:10,padding:"8px 12px",borderRadius:10,background:z.color,border:`1px solid ${z.border}`,marginBottom:8 }}>
                  <span style={{ fontSize:15,fontWeight:700,color:z.text,minWidth:20 }}>{z.zone}</span>
                  <div>
                    <p style={{ fontSize:12,fontWeight:700,color:z.text,margin:0 }}>{z.label}</p>
                    <p style={{ fontSize:11,color:z.text,opacity:0.8,margin:0 }}>{z.desc}</p>
                  </div>
                </div>
              ))}
              <p style={{ fontSize:12,color:"#888",margin:"12px 0 8px",fontWeight:600,textTransform:"uppercase",letterSpacing:0.4 }}>Select your sub-city</p>
              <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
                {SUB_CITIES.map(city=>{
                  const z=ZONE_MAP[city];
                  const zInfo=ZONE_INFO.find(zi=>zi.zone===z);
                  const selected=subCity===city;
                  return (
                    <button key={city} onClick={()=>{setSubCity(city);setZone(ZONE_MAP[city]||null);}}
                      style={{ padding:"8px 12px",borderRadius:20,border:`1.5px solid ${selected?"#064E3B":"#e5e7eb"}`,background:selected?"#064E3B":"#fafafa",color:selected?"#fff":"#444",fontSize:12,cursor:"pointer",transition:"all 0.2s",display:"flex",alignItems:"center",gap:5 }}>
                      {!selected&&zInfo&&<span style={{ fontSize:9,fontWeight:700,background:zInfo.color,color:zInfo.text,borderRadius:4,padding:"1px 4px",border:`1px solid ${zInfo.border}` }}>Z{z}</span>}
                      {city}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <div style={{ display:"flex",alignItems:"center",border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 14px",marginBottom:12,gap:10 }}>
                <span style={{ fontSize:18 }}>👨‍👩‍👧</span>
                <input type="text" value={parentName} onChange={e=>setParentName(e.target.value)} placeholder="Parent / Guardian full name"
                  style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#111" }}/>
              </div>
              <div style={{ display:"flex",alignItems:"center",border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 14px",gap:10 }}>
                <span style={{ fontSize:18 }}>📱</span>
                <input type="tel" value={parentPhone} onChange={e=>setParentPhone(e.target.value.replace(/[^0-9]/g,""))} placeholder="Parent phone" maxLength={10}
                  style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#111" }}/>
              </div>
            </div>
          )}

          <div style={{ display:"flex",gap:10,marginTop:20 }}>
            {step > 0 && (
              <button onClick={()=>{setStep(s=>s-1);setError("");}}
                style={{ flex:1,background:"#f5f5f5",color:"#444",border:"none",borderRadius:12,padding:"13px",fontSize:14,fontWeight:500,cursor:"pointer" }}>
                ← Back
              </button>
            )}
            <button onClick={next} disabled={loading}
              style={{ flex:2,background:loading?"#aaa":"#064E3B",color:"#fff",border:"none",borderRadius:12,padding:"13px",fontSize:15,fontWeight:700,cursor:loading?"not-allowed":"pointer" }}>
              {loading?"Saving…":step===4?"Save Changes ✓":"Next →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StudentSessionClock({ startTime }) {
  const [display, setDisplay] = useState("");
  useEffect(() => {
    const tick = () => {
      const s = Math.floor((Date.now() - new Date(startTime).getTime()) / 1000);
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
      setDisplay(`${h > 0 ? h + "h " : ""}${m}m ${sec}s`);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  return (
    <div style={{ background:"#ECFDF5",borderRadius:10,padding:"12px 14px",marginBottom:10,display:"flex",justifyContent:"space-between",alignItems:"center" }}>
      <div style={{ display:"flex",alignItems:"center",gap:8 }}>
        <div style={{ width:8,height:8,borderRadius:"50%",background:"#16a34a",animation:"pulse 1s ease-in-out infinite" }}/>
        <p style={{ fontSize:13,fontWeight:600,color:"#064E3B",margin:0 }}>Session in progress</p>
      </div>
      <p style={{ fontSize:16,fontWeight:700,color:"#064E3B",margin:0,fontFamily:"monospace" }}>{display}</p>
    </div>
  );
}

export default function StudentDashboard() {
  const [activeTab, setActiveTab] = useState("find");
  const [bookingTab, setBookingTab] = useState("upcoming");
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [priceMax, setPriceMax] = useState(5000);
  const [zoneFilter, setZoneFilter] = useState("");
  const [myBookings, setMyBookings] = useState([]);
  const [student, setStudent] = useState(null);
  const [user, setUser] = useState(null);
  const [showPostJob, setShowPostJob] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [myJobs, setMyJobs] = useState([]);
  const [jobApplications, setJobApplications] = useState({});
  const [expandedJob, setExpandedJob] = useState(null);
  const [editingApp, setEditingApp] = useState(null);
  const [jobPostedToast, setJobPostedToast] = useState(false);
  const [profileSavedToast, setProfileSavedToast] = useState(false);
  const [chatBooking, setChatBooking] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});

  useEffect(() => {
    const confirmedBookings = myBookings.filter(b => b.status === "pending" || b.status === "confirmed");
    if (confirmedBookings.length === 0) return;
    const checkUnread = async () => {
      const counts = {};
      for (const b of confirmedBookings) {
        const lastSeen = localStorage.getItem(`chat_last_seen_${b.id}`);
        const { count } = await supabase.from("messages").select("id", { count:"exact", head:true })
          .eq("booking_id", b.id).neq("sender_id", localStorage.getItem("user_id"))
          .gt("created_at", lastSeen ? new Date(parseInt(lastSeen)).toISOString() : "1970-01-01");
        if (count > 0) counts[b.id] = count;
      }
      setUnreadCounts(counts);
    };
    checkUnread();

    const channel = supabase
      .channel(`unread-student-${localStorage.getItem("user_id")}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => {
        checkUnread();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "bookings" }, (payload) => {
        setMyBookings(prev => prev.map(b => b.id === payload.new.id ? { ...b, session_start_time: payload.new.session_start_time, session_accepted: payload.new.session_accepted } : b));
      })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [myBookings, chatBooking]);
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "profile") setActiveTab("bookings");

    const fetchData = async () => {
      const userId = localStorage.getItem("user_id");
      const { data: userData } = await supabase.from("users").select("*").eq("id", userId).single();
      setUser(userData);
      const { data: studentData } = await supabase.from("students").select("*").eq("user_id", userId).single();
      setStudent(studentData);
      const { data: tutorsData } = await supabase.from("tutor_profiles").select("*, users(full_name, phone_number), ratings(score, feedback_text)").order("rank_score", { ascending: false });
      setTutors(tutorsData || []);
      if (studentData) {
        const { data: bookingsData } = await supabase.from("bookings").select("*, tutor_profiles(*, users(full_name))").eq("student_id", studentData.id).order("date_time", { ascending: false });
        setMyBookings(bookingsData || []);
        const { data: jobsData } = await supabase.from("job_posts").select("*").eq("student_id", studentData.id).order("created_at", { ascending: false });
        const jobs = jobsData || [];
        setMyJobs(jobs);
        if (jobs.length > 0) await loadApplications(jobs.map(j => j.id));
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  // Two-step fetch: apps first, then enrich with tutor profile data
  const loadApplications = async (jobIds) => {
    if (!jobIds || jobIds.length === 0) return;
    // Step 1: get raw applications
    const { data: appsRaw, error: appsErr } = await supabase
      .from("job_applications")
      .select("*")
      .in("job_id", jobIds)
      .order("created_at", { ascending: false });
    if (appsErr) { console.error("Apps fetch error:", appsErr.message); return; }
    if (!appsRaw || appsRaw.length === 0) { setJobApplications({}); return; }
    // Step 2: enrich with tutor profile + user info
    const tutorIds = [...new Set(appsRaw.map(a => a.tutor_id).filter(Boolean))];
    const { data: tutorData } = await supabase
      .from("tutor_profiles")
      .select("id, hourly_rate, sub_city, zone, users(full_name, phone_number)")
      .in("id", tutorIds);
    const tutorMap = {};
    (tutorData || []).forEach(t => { tutorMap[t.id] = t; });
    const enriched = appsRaw.map(app => ({ ...app, tutor_profiles: tutorMap[app.tutor_id] || null }));
    const grouped = {};
    enriched.forEach(app => {
      if (!grouped[app.job_id]) grouped[app.job_id] = [];
      grouped[app.job_id].push(app);
    });
    setJobApplications(grouped);
    };

  const filteredTutors = tutors.filter(t => {
    const matchesSearch = !search || t.users?.full_name?.toLowerCase().includes(search.toLowerCase());
    const matchesSubject = !selectedSubject || selectedSubject === "All" || t.subjects?.includes(selectedSubject);
    const matchesPrice = (t.hourly_rate ?? 0) <= priceMax;
    const matchesZone = !zoneFilter || t.zone === parseInt(zoneFilter);
    return matchesSearch && matchesSubject && matchesPrice && matchesZone;
  });

  const pendingBookings = myBookings.filter(b => b.status === "pending");
  const confirmedBookings = myBookings.filter(b => b.status === "confirmed");
  const upcomingBookings = [...pendingBookings, ...confirmedBookings];
  const previousBookings = myBookings.filter(b => b.status === "completed" || b.status === "cancelled");
  const displayBookings = bookingTab === "upcoming" ? upcomingBookings : previousBookings;

  const firstName = user?.full_name?.split(" ")[0] ?? "";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const handleJobPosted = async () => {
    setShowPostJob(false);
    setJobPostedToast(true);
    setTimeout(() => setJobPostedToast(false), 3500);
    const { data } = await supabase.from("job_posts").select("*").eq("student_id", student?.id).order("created_at", { ascending: false });
    const jobs = data || [];
    setMyJobs(jobs);
    if (jobs.length > 0) await loadApplications(jobs.map(j => j.id));
  };

  const handleProfileSaved = (updated) => {
    setStudent(s => ({...s, ...updated}));
    setShowEditProfile(false);
    setProfileSavedToast(true);
    setTimeout(() => setProfileSavedToast(false), 3000);
  };

  const handleCloseJob = async (jobId) => {
    await supabase.from("job_posts").update({ status: "closed" }).eq("id", jobId);
    setMyJobs(prev => prev.map(j => j.id === jobId ? { ...j, status: "closed" } : j));
  };

  const handleAcceptBid = async (appId, jobId) => {
    // 1. Mark this specific application as accepted
    await supabase.from("job_applications").update({ status: "accepted" }).eq("id", appId);
    // 2. Automatically close the job post since a tutor was found
    await supabase.from("job_posts").update({ status: "closed" }).eq("id", jobId);

    const app = (jobApplications[jobId] || []).find(a => a.id === appId);
    const tutorUserId = app?.tutor_profiles?.users?.user_id || app?.tutor_id;
    const { data: tutorRow } = await supabase.from("tutor_profiles").select("user_id").eq("id", app?.tutor_id).single();
    if (tutorRow?.user_id) {
      await supabase.from("notifications").insert([{
        user_id: tutorRow.user_id,
        type: "bid_accepted",
        title: "Your bid was accepted! 🎉",
        body: "A student accepted your bid. You can now contact them.",
        link_job_id: jobId,
      }]);
    }
    
    // Refresh the UI
    await loadApplications([jobId]);
    setMyJobs(prev => prev.map(j => j.id === jobId ? { ...j, status: "closed" } : j));
  };

  const handleRejectBid = async (appId, jobId) => {
    await supabase.from("job_applications").update({ status: "rejected" }).eq("id", appId);
    const app = (jobApplications[jobId] || []).find(a => a.id === appId);
    const { data: tutorRow } = await supabase.from("tutor_profiles").select("user_id").eq("id", app?.tutor_id).single();
    if (tutorRow?.user_id) {
      await supabase.from("notifications").insert([{
        user_id: tutorRow.user_id,
        type: "bid_rejected",
        title: "Bid update",
        body: "A student reviewed your bid.",
        link_job_id: jobId,
      }]);
    }
    await loadApplications([jobId]);
  };

  const [editingJob, setEditingJob] = useState(null);

  const handleAcceptSession = async (bookingId) => {
    const { error: err } = await supabase.from("bookings").update({ session_accepted: true }).eq("id", bookingId);
    if (err) return;
    setMyBookings(myBookings.map(b => b.id === bookingId ? { ...b, session_accepted: true } : b));
  };

  const formatSessionTime = (startTime) => {
    const s = Math.floor((Date.now() - new Date(startTime).getTime()) / 1000);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return `${h > 0 ? h + "h " : ""}${m}m ${sec}s`;
  };

  const handleSaveEditJob = async () => {
    if (!editingJob) return;
    const { jobId, budgetMin, budgetMax, notes } = editingJob;
    await supabase.from("job_posts")
      .update({ budget_min: parseInt(budgetMin), budget_max: parseInt(budgetMax), notes: notes.trim() })
      .eq("id", jobId);
    
    // Refresh the UI
    setMyJobs(prev => prev.map(j => j.id === jobId ? { ...j, budget_min: parseInt(budgetMin), budget_max: parseInt(budgetMax), notes: notes.trim() } : j));
    setEditingJob(null);
  };

  return (
    <main style={{ minHeight:"100vh", background:"#F7F8FA", fontFamily:"system-ui,sans-serif", paddingBottom:80 }}>
      <style>{`
        *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        @keyframes shimmer{0%,100%{opacity:1}50%{opacity:0.4}}
        @keyframes pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.15);opacity:0.8}}
        @keyframes slideDown{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}
        .fade-up{animation:fadeUp 0.4s ease both;}
        .card{transition:box-shadow 0.2s,transform 0.2s;}
        .card:hover{transform:translateY(-1px);box-shadow:0 6px 24px rgba(0,0,0,0.09)!important;}
        .btn-primary{transition:opacity 0.15s,transform 0.15s;}
        .btn-primary:active{opacity:0.85;transform:scale(0.98);}
        .tab-btn{transition:background 0.2s,color 0.2s;}
        .pill-btn{transition:all 0.18s;}
        input::placeholder{color:#B0B7C3;}
        ::-webkit-scrollbar{display:none;}
      `}</style>

      {/* Toasts */}
      {jobPostedToast && (
        <div style={{ position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:"#064E3B",color:"#fff",borderRadius:30,padding:"12px 24px",fontSize:14,fontWeight:600,zIndex:400,animation:"slideDown 0.3s ease",whiteSpace:"nowrap" }}>
          📢 Request posted! Tutors can now apply.
        </div>
      )}
      {profileSavedToast && (
        <div style={{ position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:"#064E3B",color:"#fff",borderRadius:30,padding:"12px 24px",fontSize:14,fontWeight:600,zIndex:400,animation:"slideDown 0.3s ease",whiteSpace:"nowrap" }}>
          ✅ Profile updated!
        </div>
      )}

      {showPostJob && <PostJobModal student={student} onClose={() => setShowPostJob(false)} onPosted={handleJobPosted}/>}
      {showEditProfile && <EditProfileModal student={student} user={user} onClose={() => setShowEditProfile(false)} onSaved={handleProfileSaved}/>}

      {/* Header */}
      <div style={{ background:"#064E3B", padding:"20px 20px 72px", position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute",inset:0,backgroundImage:"radial-gradient(circle at 70% 20%, rgba(255,255,255,0.04) 0%, transparent 60%)",pointerEvents:"none" }}/>
        <div style={{ position:"absolute",bottom:-1,left:0,right:0,height:32,background:"#F7F8FA",borderRadius:"24px 24px 0 0" }}/>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",position:"relative" }}>
          <div>
            <p style={{ color:"rgba(255,255,255,0.5)",fontSize:12,fontWeight:500,margin:"0 0 4px",letterSpacing:0.5,textTransform:"uppercase" }}>{greeting}</p>
            <h1 style={{ color:"#fff",fontSize:24,fontWeight:700,margin:"0 0 6px",letterSpacing:-0.5 }}>{firstName} 👋</h1>
            <p style={{ color:"rgba(255,255,255,0.45)",fontSize:13,margin:0 }}>
              {pendingBookings.length > 0
                ? <span style={{ color:"#FCD34D",fontWeight:600 }}>⏳ {pendingBookings.length} pending confirmation{pendingBookings.length>1?"s":""}</span>
                : upcomingBookings.length > 0 ? `${upcomingBookings.length} upcoming lesson${upcomingBookings.length>1?"s":""}` : "Ready to learn something new?"}
            </p>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <NotificationBell userId={user?.id} onNavigate={(n) => {
              if (n.type === "new_message" && n.link_booking_id) {
                const b = myBookings.find(x => x.id === n.link_booking_id);
                if (b) { setActiveTab("bookings"); setChatBooking(b); return; }
              }
              setActiveTab("bookings");
            }}/>
            {!loading && <Avatar name={user?.full_name} size={46} fontSize={17}/>}
          </div>
        </div>
      </div>

      <div style={{ padding:"0 16px", marginTop:-40, position:"relative" }}>
        {/* Tab switcher */}
        <div style={{ background:"#fff",borderRadius:16,padding:5,display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:4,boxShadow:"0 4px 20px rgba(0,0,0,0.08)",marginBottom:20 }} className="fade-up">
          {[
            { id:"find", label:"Find", icon:"🔍" },
            { id:"bookings", label:"Lessons", icon:"📅" },
            { id:"profile", label:"Profile", icon:"👤" },
          ].map(tab => (
            <button key={tab.id} className="tab-btn" onClick={() => setActiveTab(tab.id)}
              style={{ padding:"9px 6px",borderRadius:12,border:"none",background:activeTab===tab.id?"#064E3B":"transparent",color:activeTab===tab.id?"#fff":"#9CA3AF",fontSize:12,fontWeight:600,cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:3,position:"relative" }}>
              <span style={{ fontSize:17 }}>{tab.icon}</span>
              {tab.label}
              {tab.id==="bookings"&&pendingBookings.length>0&&(
                <div style={{ position:"absolute",top:4,right:14,width:8,height:8,background:"#F59E0B",borderRadius:"50%",animation:"pulse 1.5s ease-in-out infinite" }}/>
              )}
            </button>
          ))}
        </div>

        {/* ── FIND TUTORS ───────────────────────────────────────────────── */}
        {activeTab === "find" && (
          <div className="fade-up">
            <div style={{ background:"linear-gradient(135deg,#064E3B 0%,#0a6648 100%)",borderRadius:16,padding:"16px 20px",marginBottom:16,display:"flex",alignItems:"center",gap:14 }}>
              <div style={{ fontSize:36 }}>📢</div>
              <div style={{ flex:1 }}>
                <p style={{ color:"#fff",fontSize:15,fontWeight:700,margin:"0 0 4px" }}>Don't want to browse?</p>
                <p style={{ color:"rgba(255,255,255,0.7)",fontSize:12,margin:0,lineHeight:1.5 }}>Post your request and let tutors come to you.</p>
              </div>
              <button onClick={() => setShowPostJob(true)}
                style={{ background:"#D97706",color:"#fff",border:"none",borderRadius:12,padding:"10px 16px",fontSize:13,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap" }}>
                Post Job
              </button>
            </div>

            <div style={{ display:"flex",alignItems:"center",background:"#fff",borderRadius:14,padding:"13px 16px",marginBottom:12,gap:10,boxShadow:"0 2px 10px rgba(0,0,0,0.05)",border:"1.5px solid #F0F0F5" }}>
              <span style={{ color:"#9CA3AF" }}>🔍</span>
              <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tutors by name…"
                style={{ border:"none",outline:"none",fontSize:14,width:"100%",color:"#111",background:"transparent" }}/>
              {search && <button onClick={() => setSearch("")} style={{ background:"none",border:"none",cursor:"pointer",color:"#9CA3AF",fontSize:18,padding:0 }}>×</button>}
            </div>

            <div style={{ display:"flex",gap:8,overflowX:"auto",paddingBottom:4,marginBottom:16 }}>
              {SUBJECTS.map(s => {
                const active = selectedSubject === s.name || (s.name==="All"&&!selectedSubject);
                return (
                  <button key={s.name} className="pill-btn" onClick={() => setSelectedSubject(s.name==="All"?"":s.name)}
                    style={{ display:"flex",alignItems:"center",gap:6,padding:"8px 14px",borderRadius:30,border:`1.5px solid ${active?"#064E3B":"#E5E7EB"}`,background:active?"#064E3B":"#fff",color:active?"#fff":"#6B7280",fontSize:12,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap",flexShrink:0 }}>
                    <span style={{ fontFamily:"monospace",fontSize:13 }}>{s.icon}</span>
                    {s.name}
                  </button>
                );
              })}
            </div>

            <div style={{ display:"flex",gap:8,marginBottom:14,flexWrap:"wrap" }}>
              <select value={zoneFilter} onChange={e=>setZoneFilter(e.target.value)}
                style={{ flex:1,minWidth:110,padding:"9px 10px",borderRadius:10,border:"1.5px solid #E5E7EB",fontSize:12,color:"#374151",background:"#fff" }}>
                <option value="">All zones</option>
                <option value="1">Zone 1</option>
                <option value="2">Zone 2</option>
                <option value="3">Zone 3</option>
              </select>
              <select value={priceMax} onChange={e=>setPriceMax(parseInt(e.target.value))}
                style={{ flex:1,minWidth:110,padding:"9px 10px",borderRadius:10,border:"1.5px solid #E5E7EB",fontSize:12,color:"#374151",background:"#fff" }}>
                <option value="5000">Any price</option>
                <option value="200">Under 200 ETB/hr</option>
                <option value="400">Under 400 ETB/hr</option>
                <option value="600">Under 600 ETB/hr</option>
              </select>
            </div>

            <p style={{ fontSize:12,color:"#9CA3AF",fontWeight:500,margin:"0 0 12px",letterSpacing:0.3,textTransform:"uppercase" }}>
              {loading?"Loading…":`${filteredTutors.length} tutor${filteredTutors.length!==1?"s":""} available`}
            </p>

            {loading && [1,2,3].map(i=><SkeletonCard key={i}/>)}

            {!loading && filteredTutors.length === 0 && (
              <div style={{ textAlign:"center",padding:"48px 24px" }}>
                <div style={{ width:64,height:64,borderRadius:"50%",background:"#F3F4F6",display:"flex",alignItems:"center",justifyContent:"center",fontSize:28,margin:"0 auto 16px" }}>🔍</div>
                <p style={{ color:"#374151",fontWeight:600,fontSize:15,margin:"0 0 6px" }}>No tutors found</p>
                <button onClick={()=>{setSearch("");setSelectedSubject("");}}
                  style={{ background:"#064E3B",color:"#fff",border:"none",borderRadius:10,padding:"10px 22px",fontSize:13,fontWeight:600,cursor:"pointer" }}>
                  Clear filters
                </button>
              </div>
            )}

            {!loading && filteredTutors.map((tutor) => {
              const ratings = tutor.ratings ?? [];
              const avgRating = ratings.length ? (ratings.reduce((s,r)=>s+r.score,0)/ratings.length) : null;
              const topReview = ratings.find(r=>r.feedback_text);
              const zoneDelta = student?.zone && tutor?.zone ? Math.abs(student.zone - tutor.zone) : null;
              const tFeeDisplay = zoneDelta === 0 ? 50 : zoneDelta === 1 ? 100 : zoneDelta === 2 ? 150 : null;
              return (
                <div key={tutor.id} className="card" style={{ background:"#fff",borderRadius:18,padding:"18px",marginBottom:12,boxShadow:"0 2px 10px rgba(0,0,0,0.05)" }}>
                  <div style={{ display:"flex",alignItems:"center",gap:14,marginBottom:14 }}>
                    <Avatar name={tutor.users?.full_name} size={50} fontSize={18}/>
                    <div style={{ flex:1 }}>
                      <p style={{ fontWeight:700,fontSize:15,color:"#111",margin:"0 0 4px",display:"flex",alignItems:"center",gap:5 }}>
                        {tutor.users?.full_name}
                        {tutor.verified && <span title="Verified tutor" style={{ fontSize:13 }}>🛡️</span>}
                      </p>
                      <div style={{ display:"flex",flexWrap:"wrap",gap:5 }}>
                        {tutor.subjects?.slice(0,3).map(s=>(
                          <span key={s} style={{ background:"#F0FDF4",color:"#166534",borderRadius:6,padding:"2px 8px",fontSize:11,fontWeight:600 }}>{s}</span>
                        ))}
                      </div>
                    </div>
                    <div style={{ textAlign:"right",flexShrink:0 }}>
                      <p style={{ fontSize:16,fontWeight:700,color:"#064E3B",margin:"0 0 3px" }}>{tutor.hourly_rate} <span style={{ fontSize:11,fontWeight:500,color:"#9CA3AF" }}>ETB/hr</span></p>
                      {avgRating !== null && (
                        <div style={{ display:"flex",alignItems:"center",gap:4,justifyContent:"flex-end" }}>
                          <StarRating score={Math.round(avgRating)}/>
                          <span style={{ fontSize:11,color:"#9CA3AF",fontWeight:500 }}>{avgRating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {tutor.sub_city && (
                    <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:10 }}>
                      <span style={{ fontSize:12 }}>📍</span>
                      <span style={{ fontSize:12,color:"#6B7280" }}>{tutor.sub_city} · Zone {tutor.zone}</span>
                      {tFeeDisplay !== null && zoneDelta > 0 && (
                        <span style={{ fontSize:11,background:"#FEF9C3",color:"#713F12",borderRadius:6,padding:"2px 8px",fontWeight:600,marginLeft:"auto" }}>🚗 {tFeeDisplay} ETB</span>
                      )}
                      {zoneDelta === 0 && (
                        <span style={{ fontSize:11,background:"#ECFDF5",color:"#065F46",borderRadius:6,padding:"2px 8px",fontWeight:600,marginLeft:"auto" }}>🏠 Same zone · 50 ETB</span>
                      )}
                    </div>
                  )}

                  <p style={{ fontSize:13,color:"#6B7280",margin:"0 0 12px",lineHeight:1.6,display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden" }}>{tutor.bio}</p>

                  <div style={{ display:"flex",gap:5,flexWrap:"wrap",marginBottom:14 }}>
                    {tutor.grade_levels?.slice(0,4).map(g=>(
                      <span key={g} style={{ background:"#F9FAFB",color:"#6B7280",border:"1px solid #E5E7EB",borderRadius:6,padding:"3px 8px",fontSize:11,fontWeight:500 }}>{g}</span>
                    ))}
                    {tutor.grade_levels?.length > 4 && (
                      <span style={{ background:"#F9FAFB",color:"#9CA3AF",border:"1px solid #E5E7EB",borderRadius:6,padding:"3px 8px",fontSize:11 }}>+{tutor.grade_levels.length-4}</span>
                    )}
                  </div>

                  {topReview && (
                    <div style={{ background:"#FAFAFA",borderRadius:10,padding:"10px 12px",marginBottom:14,borderLeft:"3px solid #064E3B" }}>
                      <StarRating score={topReview.score}/>
                      <p style={{ fontSize:12,color:"#6B7280",margin:"4px 0 0",fontStyle:"italic",lineHeight:1.5 }}>"{topReview.feedback_text}"</p>
                    </div>
                  )}

                  <div style={{ display:"flex",gap:8 }}>
                    <a href={`/tutor-profile/${tutor.id}`}
                      style={{ flex:1,display:"flex",alignItems:"center",justifyContent:"center",background:"#F9FAFB",color:"#374151",borderRadius:10,padding:"11px",fontSize:13,fontWeight:600,textDecoration:"none",border:"1px solid #E5E7EB" }}>
                      View Profile
                    </a>
                    <a href={`/booking?tutorId=${tutor.id}`} className="btn-primary"
                      style={{ flex:2,display:"flex",alignItems:"center",justifyContent:"center",background:"#064E3B",color:"#fff",borderRadius:10,padding:"11px",fontSize:13,fontWeight:600,textDecoration:"none",gap:6 }}>
                      Book Monthly →
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── MY LESSONS ───────────────────────────────────────────────── */}
        {activeTab === "bookings" && (
          <div className="fade-up">
            {pendingBookings.length > 0 && (
              <div style={{ background:"#FFF8EC",border:"1.5px solid #F59E0B",borderRadius:14,padding:"12px 16px",marginBottom:16,display:"flex",alignItems:"center",gap:12 }}>
                <div style={{ width:10,height:10,borderRadius:"50%",background:"#F59E0B",animation:"pulse 1.5s ease-in-out infinite",flexShrink:0 }}/>
                <p style={{ fontSize:13,color:"#B45309",fontWeight:600,margin:0 }}>
                  {pendingBookings.length} booking{pendingBookings.length>1?"s":""} waiting for tutor confirmation — pinned below
                </p>
              </div>
            )}

            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:16 }}>
              {[
                { label:"Upcoming",value:upcomingBookings.length,icon:"📅",accent:"#064E3B" },
                { label:"Completed",value:previousBookings.filter(b=>b.status==="completed").length,icon:"✅",accent:"#0369A1" },
              ].map(stat=>(
                <div key={stat.label} style={{ background:"#fff",borderRadius:14,padding:"16px",boxShadow:"0 2px 8px rgba(0,0,0,0.05)",display:"flex",alignItems:"center",gap:12 }}>
                  <div style={{ width:42,height:42,borderRadius:12,background:`${stat.accent}12`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20 }}>{stat.icon}</div>
                  <div>
                    <p style={{ fontSize:22,fontWeight:700,color:stat.accent,margin:0,lineHeight:1 }}>{stat.value}</p>
                    <p style={{ fontSize:11,color:"#9CA3AF",margin:"3px 0 0",fontWeight:500 }}>{stat.label}</p>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display:"flex",background:"#fff",borderRadius:12,padding:4,gap:4,marginBottom:16,boxShadow:"0 2px 8px rgba(0,0,0,0.05)" }}>
              {[
                { id:"upcoming",label:`Upcoming (${upcomingBookings.length})` },
                { id:"previous",label:`History (${previousBookings.length})` },
              ].map(t=>(
                <button key={t.id} className="tab-btn" onClick={() => setBookingTab(t.id)}
                  style={{ flex:1,padding:"9px",borderRadius:10,border:"none",background:bookingTab===t.id?"#064E3B":"transparent",color:bookingTab===t.id?"#fff":"#9CA3AF",fontSize:13,fontWeight:600,cursor:"pointer" }}>
                  {t.label}
                </button>
              ))}
            </div>

            {displayBookings.length === 0 && (
              <div style={{ textAlign:"center",padding:"48px 24px" }}>
                <div style={{ width:64,height:64,borderRadius:"50%",background:"#F3F4F6",display:"flex",alignItems:"center",justifyContent:"center",fontSize:28,margin:"0 auto 16px" }}>
                  {bookingTab==="upcoming"?"📭":"🕐"}
                </div>
                <p style={{ color:"#374151",fontWeight:600,fontSize:15,margin:"0 0 6px" }}>
                  {bookingTab==="upcoming"?"No upcoming lessons":"No lesson history yet"}
                </p>
                {bookingTab==="upcoming" && (
                  <button onClick={() => setActiveTab("find")}
                    style={{ background:"#064E3B",color:"#fff",border:"none",borderRadius:10,padding:"10px 22px",fontSize:13,fontWeight:600,cursor:"pointer" }}>
                    Find a Tutor
                  </button>
                )}
              </div>
            )}

            {displayBookings.map((booking) => {
              const cfg = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;
              const isPending = booking.status === "pending";
              const subjectClean = booking.subject?.split(",")[0];
              const date = new Date(booking.date_time);
              return (
                <div key={booking.id} className="card"
                  style={{ background:"#fff",borderRadius:18,padding:"18px",marginBottom:12,boxShadow:isPending?"0 0 0 2px #F59E0B, 0 4px 16px rgba(245,158,11,0.12)":"0 2px 10px rgba(0,0,0,0.05)" }}>
                  {isPending && (
                    <div style={{ display:"flex",alignItems:"center",gap:6,marginBottom:10,background:"#FFF8EC",borderRadius:8,padding:"6px 12px" }}>
                      <div style={{ width:8,height:8,borderRadius:"50%",background:"#F59E0B",animation:"pulse 1.5s ease-in-out infinite" }}/>
                      <span style={{ fontSize:12,color:"#B45309",fontWeight:700 }}>📌 Pinned — Awaiting tutor confirmation</span>
                    </div>
                  )}
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14 }}>
                    <span style={{ background:"#F0FDF4",color:"#166534",borderRadius:8,padding:"5px 12px",fontSize:12,fontWeight:700,letterSpacing:0.3 }}>{subjectClean}</span>
                    <span style={{ display:"flex",alignItems:"center",gap:5,background:cfg.bg,color:cfg.color,borderRadius:20,padding:"4px 10px",fontSize:11,fontWeight:600 }}>
                      <span style={{ width:6,height:6,borderRadius:"50%",background:cfg.dot,display:"inline-block" }}/>
                      {cfg.label}
                    </span>
                  </div>
                  <div style={{ display:"flex",alignItems:"center",gap:12,marginBottom:10 }}>
                    <div style={{ width:42,height:42,borderRadius:12,background:"#F0FDF4",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                      <span style={{ fontSize:10,fontWeight:700,color:"#166534",textTransform:"uppercase",lineHeight:1 }}>{date.toLocaleString("en-US",{month:"short"})}</span>
                      <span style={{ fontSize:20,fontWeight:700,color:"#064E3B",lineHeight:1.1 }}>{date.getDate()}</span>
                    </div>
                    <div>
                      <p style={{ fontWeight:600,fontSize:14,color:"#111",margin:"0 0 2px" }}>{date.toLocaleString("en-US",{ weekday:"long" })} · {date.toLocaleString("en-US",{ hour:"2-digit",minute:"2-digit" })}</p>
                      <p style={{ fontSize:13,color:"#6B7280",margin:0 }}>with {booking.tutor_profiles?.users?.full_name}</p>
                    </div>
                  </div>
                  {booking.sessions_per_month > 0 && (
                    <div style={{ background:"#F5ECD7",borderRadius:10,padding:"10px 12px",marginBottom:10 }}>
                      <div style={{ display:"flex",justifyContent:"space-between" }}>
                        <span style={{ fontSize:12,color:"#555" }}>Sessions/month</span>
                        <span style={{ fontSize:12,fontWeight:600,color:"#064E3B" }}>{booking.sessions_per_month}</span>
                      </div>
                      {booking.duration_months > 0 && (
                        <div style={{ display:"flex",justifyContent:"space-between",marginTop:4 }}>
                          <span style={{ fontSize:12,color:"#555" }}>Plan duration</span>
                          <span style={{ fontSize:12,fontWeight:600,color:"#064E3B" }}>{booking.duration_months} month{booking.duration_months>1?"s":""}</span>
                        </div>
                      )}
                      {booking.session_days?.length > 0 && (
                        <div style={{ display:"flex",justifyContent:"space-between",marginTop:4 }}>
                          <span style={{ fontSize:12,color:"#555" }}>Days</span>
                          <span style={{ fontSize:12,fontWeight:600,color:"#064E3B" }}>{booking.session_days.join(", ")}</span>
                        </div>
                      )}
                      {booking.grand_total > 0 ? (
                        <div style={{ display:"flex",justifyContent:"space-between",marginTop:4 }}>
                          <span style={{ fontSize:12,color:"#555" }}>Total ({booking.duration_months} mo)</span>
                          <span style={{ fontSize:13,fontWeight:700,color:"#064E3B" }}>{booking.grand_total?.toLocaleString()} ETB</span>
                        </div>
                      ) : booking.monthly_total > 0 ? (
                        <div style={{ display:"flex",justifyContent:"space-between",marginTop:4 }}>
                          <span style={{ fontSize:12,color:"#555" }}>Monthly total</span>
                          <span style={{ fontSize:13,fontWeight:700,color:"#064E3B" }}>{booking.monthly_total?.toLocaleString()} ETB</span>
                        </div>
                      ) : null}
                    </div>
                  )}
                  <p style={{ fontSize:12,color:"#9CA3AF",margin:"0 0 12px",display:"flex",alignItems:"center",gap:6 }}>
                    <span>{booking.session_type==="face_to_face"?"📍":"💻"}</span>
                    {booking.session_type==="face_to_face"?"In-person session":"Online session"}
                  </p>
                  
                  {booking.status==="cancelled"&&booking.decline_reason&&(
                    <div style={{ background:"#FFF1F2",border:"1px solid #FECDD3",borderRadius:10,padding:"10px 12px",marginBottom:12 }}>
                      <p style={{ fontSize:12,color:"#9F1239",margin:0,fontWeight:500 }}>Decline reason: {booking.decline_reason}</p>
                    </div>
                  )}

                  {booking.status === "confirmed" && (
                    <div style={{ display:"flex", alignItems:"center", gap:6,
                      background:booking.payment_status==="paid"?"#ECFDF5":"#FFF8EC",
                      borderRadius:10, padding:"8px 12px", marginBottom:10 }}>
                      <span style={{ fontSize:12, fontWeight:600,
                        color:booking.payment_status==="paid"?"#065F46":"#B45309" }}>
                        {booking.payment_status==="paid" ? "💰 Paid this cycle" : "⏳ Payment due to tutor"}
                      </span>
                    </div>
                  )}
                  {(booking.status === "pending" || booking.status === "confirmed") && (
                    <button onClick={() => setChatBooking(booking)}
                      style={{ width:"100%", background:"#F0FDF4", color:"#064E3B",
                        border:"1.5px solid #D1FAE5", borderRadius:10, padding:"10px",
                        fontSize:13, fontWeight:600, cursor:"pointer", marginBottom:10,
                        position:"relative" }}>
                      💬 Message {booking.tutor_profiles?.users?.full_name?.split(" ")[0]}
                      {unreadCounts[booking.id] > 0 && (
                        <span style={{ position:"absolute", top:-6, right:-6, background:"#D97706",
                          color:"#fff", borderRadius:"50%", width:18, height:18, fontSize:10,
                          display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700 }}>
                          {unreadCounts[booking.id]}
                        </span>
                      )}
                    </button>
                  )}

                  {booking.status==="confirmed" && booking.session_start_time && !booking.session_accepted && (
                    <div style={{ background:"#FFF8EC",border:"1.5px solid #F59E0B",borderRadius:10,padding:"12px 14px",marginBottom:10 }}>
                      <p style={{ fontSize:13,color:"#B45309",fontWeight:600,margin:"0 0 8px" }}>🔔 Your tutor started the session</p>
                      <button onClick={()=>handleAcceptSession(booking.id)}
                        style={{ width:"100%",background:"#064E3B",color:"#fff",border:"none",borderRadius:10,padding:"10px",fontSize:13,fontWeight:700,cursor:"pointer" }}>
                        ✅ Accept & Start
                      </button>
                    </div>
                  )}
                  {booking.status==="confirmed" && booking.session_start_time && booking.session_accepted && (
                    <StudentSessionClock startTime={booking.session_start_time}/>
                  )}
                  {booking.status==="confirmed" && !booking.session_start_time && (
                    <p style={{ fontSize:12,color:"#9CA3AF",textAlign:"center",margin:0,fontStyle:"italic" }}>Waiting for your tutor to start the session</p>
                  )}
                  {booking.status==="completed"&&(
                    <a href={`/rating?bookingId=${booking.id}`} className="btn-primary" style={{ display:"flex",alignItems:"center",justifyContent:"center",gap:6,width:"100%",background:"#FEF3C7",color:"#92400E",borderRadius:12,padding:"13px",fontSize:13,fontWeight:700,textDecoration:"none",boxSizing:"border-box" }}>⭐ Rate this session</a>
                  )}
                  {booking.status==="pending"&&(
                    <p style={{ fontSize:12,color:"#B45309",textAlign:"center",margin:0,fontWeight:500,background:"#FFF8EC",borderRadius:10,padding:"10px" }}>⏳ Waiting for tutor confirmation</p>
                  )}
                </div>
              );
            })}

            {myJobs.length > 0 && (
              <div style={{ marginTop:8 }}>
                <p style={{ fontSize:13,fontWeight:700,color:"#374151",margin:"0 0 10px",textTransform:"uppercase",letterSpacing:0.5 }}>My Tutor Requests</p>

                {/* Edit Request Modal */}
                {editingJob && (
                  <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:16 }}>
                    <div style={{ background:"linear-gradient(160deg,#0a6648 0%,#c8d9c2 100%)",borderRadius:24,padding:"28px 20px",width:"100%",maxWidth:420,position:"relative" }}>
                      
                      {/* Animation specific to this modal */}
                      <style>{`@keyframes fadeUpJob{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}.job-in{animation:fadeUpJob 0.35s ease both;}`}</style>
                      
                      {/* Translucent Close Button */}
                      <button onClick={()=>setEditingJob(null)} style={{ position:"absolute",top:16,right:18,background:"rgba(255,255,255,0.2)",border:"none",borderRadius:"50%",width:32,height:32,fontSize:16,color:"#fff",cursor:"pointer",zIndex:1 }}>✕</button>

                      {/* Inner White Card with Animation */}
                      <div className="job-in" style={{ background:"#fff",borderRadius:18,padding:"22px 18px" }}>
                        
                        {/* Header matching profile wizard */}
                        <div style={{ textAlign:"center",marginBottom:18 }}>
                          <div style={{ fontSize:38,marginBottom:8 }}>✏️</div>
                          <h3 style={{ fontSize:17,fontWeight:700,color:"#064E3B",margin:"0 0 4px" }}>Edit Request</h3>
                          <p style={{ fontSize:12,color:"#888",margin:0 }}>Update your budget or notes</p>
                        </div>

                        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14 }}>
                          <div>
                            <p style={{ fontSize:12,color:"#888",margin:"0 0 6px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Min (ETB)</p>
                            <div style={{ display:"flex",alignItems:"center",border:"1px solid #e5e7eb",borderRadius:10,padding:"10px 14px" }}>
                              <input type="number" value={editingJob.budgetMin} onChange={e=>setEditingJob(j=>({...j,budgetMin:e.target.value}))} onKeyDown={e=>["-","e","+"].includes(e.key)&&e.preventDefault()}
                                style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#064E3B",fontWeight:700,background:"transparent" }}/>
                            </div>
                          </div>
                          <div>
                            <p style={{ fontSize:12,color:"#888",margin:"0 0 6px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Max (ETB)</p>
                            <div style={{ display:"flex",alignItems:"center",border:"1px solid #e5e7eb",borderRadius:10,padding:"10px 14px" }}>
                              <input type="number" value={editingJob.budgetMax} onChange={e=>setEditingJob(j=>({...j,budgetMax:e.target.value}))} onKeyDown={e=>["-","e","+"].includes(e.key)&&e.preventDefault()}
                                style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#064E3B",fontWeight:700,background:"transparent" }}/>
                            </div>
                          </div>
                        </div>

                        <p style={{ fontSize:12,color:"#888",margin:"0 0 6px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Notes</p>
                        <div style={{ border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 14px",marginBottom:20 }}>
                           <textarea value={editingJob.notes} onChange={e=>setEditingJob(j=>({...j,notes:e.target.value}))} rows={4}
                             style={{ border:"none",outline:"none",fontSize:14,width:"100%",color:"#111",resize:"none",boxSizing:"border-box",lineHeight:1.5,background:"transparent" }}/>
                        </div>
                        
                        {/* Button matching profile wizard */}
                        <button onClick={handleSaveEditJob}
                          style={{ width:"100%",background:"#064E3B",color:"#fff",border:"none",borderRadius:12,padding:"13px",fontSize:15,fontWeight:700,cursor:"pointer" }}>
                          Save Changes ✓
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {myJobs.map(job => {
                  const apps = jobApplications[job.id] || [];
                  const isExpanded = expandedJob === job.id;
                  return (
                    <div key={job.id} style={{ background:"#fff",borderRadius:14,padding:"14px 16px",marginBottom:12,boxShadow:"0 2px 8px rgba(0,0,0,0.05)",border:`1.5px solid ${job.status==="open"?"#D97706":"#e5e7eb"}` }}>
                      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8 }}>
                        <div>
                          <span style={{ fontSize:14,fontWeight:700,color:"#064E3B" }}>{job.subject}</span>
                          <span style={{ fontSize:12,color:"#888",marginLeft:8 }}>{job.grade_level}</span>
                        </div>
                        <span style={{ fontSize:11,padding:"3px 10px",borderRadius:20,background:job.status==="open"?"#FEF9C3":"#F3F4F6",color:job.status==="open"?"#713F12":"#9CA3AF",fontWeight:600 }}>
                          {job.status==="open"?"🟡 Open":"Closed"}
                        </span>
                      </div>
                      <p style={{ fontSize:12,color:"#888",margin:"0 0 4px" }}>
                        {job.days_per_week}x/week · {job.budget_min?.toLocaleString()}–{job.budget_max?.toLocaleString()} ETB/mo
                        {job.sub_city && ` · ${job.sub_city}`}
                      </p>
                      {job.notes && <p style={{ fontSize:12,color:"#555",margin:"4px 0 8px",fontStyle:"italic" }}>{job.notes}</p>}

                      {/* Bids toggle button */}
                      <button onClick={() => setExpandedJob(isExpanded ? null : job.id)}
                        style={{ marginTop:10,width:"100%",background:apps.length>0?"#064E3B":"#f3f4f6",color:apps.length>0?"#fff":"#9CA3AF",border:"none",borderRadius:10,padding:"11px 14px",fontSize:13,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"space-between" }}>
                        <span>{apps.length > 0 ? `🎯 ${apps.length} bid${apps.length>1?"s":""} received` : "📭 No bids yet"}</span>
                        {apps.length > 0 && <span style={{ fontSize:12,opacity:0.75 }}>{isExpanded?"▲ Hide":"▼ View"}</span>}
                      </button>

                      {/* Bids list */}
                      {isExpanded && apps.length > 0 && (
                        <div style={{ marginTop:10 }}>
                          {apps.map((app) => {
                            const tutorName = app.tutor_profiles?.users?.full_name ?? "Tutor";
                            const tutorPhone = app.tutor_profiles?.users?.phone_number;
                            const tutorRate = app.tutor_profiles?.hourly_rate;
                            const tutorCity = app.tutor_profiles?.sub_city;
                            return (
                              <div key={app.id} style={{ background:"#F9FAFB",borderRadius:12,padding:"14px",marginBottom:10,border:"1px solid #E5E7EB" }}>
                                <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10 }}>
                                  <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                                    <div style={{ width:40,height:40,borderRadius:"50%",background:"#064E3B",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontWeight:700,fontSize:16,flexShrink:0 }}>
                                      {tutorName.charAt(0)}
                                    </div>
                                    <div>
                                      <p style={{ fontWeight:700,fontSize:14,color:"#111",margin:0 }}>{tutorName}</p>
                                      {tutorCity && <p style={{ fontSize:11,color:"#9CA3AF",margin:"2px 0 0" }}>📍 {tutorCity}</p>}
                                    </div>
                                  </div>
                                  <div style={{ textAlign:"right" }}>
                                    {app.bid_amount ? (
                                      <p style={{ fontSize:17,fontWeight:700,color:"#064E3B",margin:0 }}>{app.bid_amount.toLocaleString()} <span style={{ fontSize:11,color:"#9CA3AF",fontWeight:400 }}>ETB/mo</span></p>
                                    ) : tutorRate ? (
                                      <p style={{ fontSize:14,fontWeight:700,color:"#064E3B",margin:0 }}>{tutorRate} <span style={{ fontSize:11,color:"#9CA3AF",fontWeight:400 }}>ETB/hr</span></p>
                                    ) : null}
                                  </div>
                                </div>
                                
                                {app.message && (
                                  <p style={{ fontSize:13,color:"#555",margin:"0 0 10px",lineHeight:1.6,background:"#fff",borderRadius:8,padding:"10px 12px",borderLeft:"3px solid #064E3B" }}>
                                    "{app.message}"
                                  </p>
                                )}

                                {/* Dynamic Action Buttons based on Status */}
                                {app.status === "accepted" ? (
                                  tutorPhone && (
                                    <a href={`tel:${tutorPhone}`}
                                      style={{ display:"flex",alignItems:"center",justifyContent:"center",gap:6,width:"100%",background:"#064E3B",color:"#fff",borderRadius:10,padding:"11px",fontSize:13,fontWeight:700,textDecoration:"none",boxSizing:"border-box" }}>
                                      📞 Contact {tutorName.split(" ")[0]}
                                    </a>
                                  )
                                ) : app.status === "rejected" ? (
                                  <div style={{ background:"#FEE2E2", borderRadius:8, padding:"8px", textAlign:"center" }}>
                                    <span style={{ fontSize:12, color:"#EF4444", fontWeight:600 }}>Declined</span>
                                  </div>
                                ) : (
                                  <div style={{ display:"flex", gap:10, marginTop:12 }}>
                                    <button onClick={() => handleRejectBid(app.id, job.id)}
                                      style={{ flex:1, background:"#fff", border:"1.5px solid #FEE2E2", color:"#EF4444", borderRadius:10, padding:"10px", fontSize:13, fontWeight:600, cursor:"pointer" }}>
                                      ✕ Reject
                                    </button>
                                    <button onClick={() => handleAcceptBid(app.id, job.id)}
                                      style={{ flex:1, background:"#064E3B", color:"#fff", border:"none", borderRadius:10, padding:"10px", fontSize:13, fontWeight:600, cursor:"pointer" }}>
                                      ✓ Accept
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {job.status==="open" && (
                        <div style={{ display:"flex", gap:8, marginTop:12 }}>
                          <button onClick={()=>setEditingJob({ jobId:job.id, budgetMin:job.budget_min||"", budgetMax:job.budget_max||"", notes:job.notes||"" })} 
                            style={{ flex:1, background:"#F3F4F6", border:"none", borderRadius:10, padding:"9px", fontSize:12, color:"#374151", cursor:"pointer", fontWeight:600 }}>
                            ✏️ Edit Request
                          </button>
                          <button onClick={()=>handleCloseJob(job.id)} 
                            style={{ flex:1, background:"#fff", border:"1.5px solid #E5E7EB", borderRadius:10, padding:"9px", fontSize:12, color:"#6B7280", cursor:"pointer", fontWeight:600 }}>
                            Close Request
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── PROFILE ──────────────────────────────────────────────────── */}
        {activeTab === "profile" && (
          <div className="fade-up">
            <div style={{ background:"#064E3B",borderRadius:20,padding:"24px 20px",marginBottom:16,position:"relative",overflow:"hidden" }}>
              <div style={{ position:"absolute",top:-20,right:-20,width:100,height:100,borderRadius:"50%",background:"rgba(255,255,255,0.05)",pointerEvents:"none" }}/>
              <div style={{ display:"flex",alignItems:"center",gap:16,marginBottom:16 }}>
                <Avatar name={user?.full_name} size={60} fontSize={22}/>
                <div>
                  <p style={{ fontWeight:700,fontSize:18,color:"#fff",margin:"0 0 4px" }}>{user?.full_name}</p>
                  <p style={{ fontSize:13,color:"rgba(255,255,255,0.5)",margin:"0 0 8px" }}>{user?.phone_number}</p>
                  <span style={{ background:"rgba(255,255,255,0.12)",color:"rgba(255,255,255,0.8)",borderRadius:20,padding:"4px 12px",fontSize:12,fontWeight:600 }}>
                    Student · {student?.grade_level}
                  </span>
                </div>
              </div>
              <button onClick={() => setShowEditProfile(true)}
                style={{ width:"100%",background:"rgba(255,255,255,0.15)",color:"#fff",border:"1px solid rgba(255,255,255,0.3)",borderRadius:12,padding:"11px",fontSize:14,fontWeight:600,cursor:"pointer" }}>
                ✏️ Edit My Profile
              </button>
            </div>

            <div style={{ background:"#fff",borderRadius:18,overflow:"hidden",marginBottom:16,boxShadow:"0 2px 10px rgba(0,0,0,0.05)" }}>
              {[
                { icon:"🎂",label:"Age",value:student?.age?`${student.age} years old`:null },
                { icon:"🏫",label:"School",value:student?.school_name },
                { icon:"📍",label:"Location",value:student?.sub_city?`${student.sub_city} (Zone ${student.zone})`:null },
                { icon:"👨‍👩‍👧",label:"Parent / Guardian",value:student?.parent_name },
                { icon:"📱",label:"Parent's phone",value:student?.parent_phone },
              ].map((item,i,arr)=>(
                <div key={i} style={{ display:"flex",alignItems:"center",padding:"14px 18px",borderBottom:i<arr.length-1?"1px solid #F3F4F6":"none" }}>
                  <span style={{ fontSize:18,marginRight:14,width:24,textAlign:"center" }}>{item.icon}</span>
                  <p style={{ fontSize:13,color:"#9CA3AF",margin:0,flex:1 }}>{item.label}</p>
                  <p style={{ fontSize:13,color:"#111",fontWeight:500,margin:0,textAlign:"right" }}>{item.value??"—"}</p>
                </div>
              ))}
            </div>

            <div style={{ background:"#fff",borderRadius:18,padding:"18px",marginBottom:16,boxShadow:"0 2px 10px rgba(0,0,0,0.05)" }}>
              <p style={{ fontSize:13,fontWeight:700,color:"#374151",margin:"0 0 12px",textTransform:"uppercase",letterSpacing:0.5 }}>My Subjects</p>
              <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
                {student?.subjects?.length
                  ? student.subjects.map(s=>(
                    <span key={s} style={{ background:"#F0FDF4",color:"#166534",border:"1.5px solid #D1FAE5",borderRadius:20,padding:"7px 16px",fontSize:13,fontWeight:600 }}>{s}</span>
                  ))
                  : <p style={{ fontSize:13,color:"#9CA3AF",margin:0 }}>No subjects added yet</p>
                }
              </div>
            </div>

            <button style={{ width:"100%",background:"#fff",color:"#EF4444",border:"1.5px solid #FEE2E2",borderRadius:14,padding:"14px",fontSize:14,fontWeight:600,cursor:"pointer",boxShadow:"0 2px 8px rgba(0,0,0,0.04)" }}
              onClick={() => { localStorage.clear(); window.location.href="/login"; }}>
              Sign Out
            </button>
          </div>
        )}
      </div>

      {/* Bottom nav */}
      <div style={{ position:"fixed",bottom:0,left:0,right:0,background:"#fff",borderTop:"1px solid #F3F4F6",padding:"10px 0 14px",display:"flex",justifyContent:"space-around",boxShadow:"0 -4px 20px rgba(0,0,0,0.06)",zIndex:100 }}>
        {[
          { id:"find",icon:"🔍",label:"Find" },
          { id:"bookings",icon:"📅",label:"Lessons" },
          { id:"profile",icon:"👤",label:"Profile" },
        ].map(tab=>(
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:3,background:"none",border:"none",cursor:"pointer",padding:"4px 20px",position:"relative" }}>
            <span style={{ fontSize:21,filter:activeTab===tab.id?"none":"grayscale(1) opacity(0.5)" }}>{tab.icon}</span>
            <span style={{ fontSize:11,color:activeTab===tab.id?"#064E3B":"#9CA3AF",fontWeight:activeTab===tab.id?700:400 }}>{tab.label}</span>
            {tab.id==="bookings"&&pendingBookings.length>0&&(
              <div style={{ position:"absolute",top:0,right:14,width:8,height:8,background:"#F59E0B",borderRadius:"50%",animation:"pulse 1.5s ease-in-out infinite" }}/>
            )}
            {activeTab===tab.id&&(
              <div style={{ position:"absolute",top:-10,left:"50%",transform:"translateX(-50%)",width:28,height:3,background:"#064E3B",borderRadius:"0 0 3px 3px" }}/>
            )}
          </button>
        ))}
      </div>

      {chatBooking && (
        <ChatWindow
          bookingId={chatBooking.id}
          currentUserId={localStorage.getItem("user_id")}
          otherPersonName={chatBooking.tutor_profiles?.users?.full_name}
          onClose={() => setChatBooking(null)}
        />
      )}
    </main>
  );
 }