"use client";
import { useState, useEffect, useMemo } from "react";
import { supabase } from "../supabaseClient";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

const WEEKDAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const MONTH_OPTIONS = [1,2,3,4,6];

function zoneDiff(z1, z2) {
  if (!z1 || !z2) return null;
  return Math.abs(z1 - z2);
}

function transportFee(diff) {
  if (diff === null) return null;
  if (diff === 0) return 50;
  if (diff === 1) return 100;
  return 150;
}

function BookingForm() {
  const [tutor, setTutor] = useState(null);
  const [student, setStudent] = useState(null);
  const [fetching, setFetching] = useState(true);

  // Wizard steps: 0=subjects, 1=session type, 2=days, 3=time, 4=duration, 5=confirm
  const [step, setStep] = useState(0);
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [sessionType, setSessionType] = useState("");
  const [selectedDays, setSelectedDays] = useState([]);
  const [time, setTime] = useState("");
  const [months, setMonths] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const searchParams = useSearchParams();
  const tutorId = searchParams.get("tutorId");

  useEffect(() => {
    const fetchData = async () => {
      setFetching(true);
      const userId = localStorage.getItem("user_id");
      const [{ data: tutorData }, { data: studentData }] = await Promise.all([
        supabase.from("tutor_profiles").select("*, users(full_name)").eq("id", tutorId).single(),
        supabase.from("students").select("*, users(full_name)").eq("user_id", userId).single(),
      ]);
      setTutor(tutorData);
      setStudent(studentData);
      setFetching(false);
    };
    if (tutorId) fetchData();
  }, [tutorId]);

  const sessionsPerMonth = useMemo(() => selectedDays.length * 4, [selectedDays]);
  const totalSessions = useMemo(() => sessionsPerMonth * months, [sessionsPerMonth, months]);
  const diff = useMemo(() => zoneDiff(student?.zone, tutor?.zone), [student, tutor]);
  const tFee = useMemo(() => sessionType === "online" ? 0 : (diff !== null ? transportFee(diff) : null), [sessionType, diff]);
  const monthlyTuition = useMemo(() => sessionsPerMonth * (tutor?.hourly_rate || 0), [sessionsPerMonth, tutor]);
  const monthlyTotal = useMemo(() => monthlyTuition + (tFee || 0), [monthlyTuition, tFee]);
  const grandTotal = useMemo(() => monthlyTotal * months, [monthlyTotal, months]);

  const toggleDay = (day) => setSelectedDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]);
  const toggleSubject = (s) => setSelectedSubjects(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);

  const TOTAL_STEPS = 5; // 0-4, step 5 = success

  const next = () => {
    setError("");
    if (step === 0 && !selectedSubjects.length) { setError("Please select at least one subject."); return; }
    if (step === 1 && !sessionType) { setError("Please select a session type."); return; }
    if (step === 2 && selectedDays.length === 0) { setError("Please select at least one day per week."); return; }
    if (step === 3 && !time) { setError("Please select a session time."); return; }
    if (step === 4) { handleBooking(); return; }
    setStep(s => s + 1);
  };

  const handleBooking = async () => {
    setLoading(true);
    setError("");
    const studentUserId = localStorage.getItem("user_id");
    const { data: studentRow } = await supabase.from("students").select("id").eq("user_id", studentUserId).single();
    const now = new Date();
    const anchor = new Date(now);
    anchor.setDate(now.getDate() + ((1 + 7 - now.getDay()) % 7 || 7));
    const [h, m] = time.split(":").map(Number);
    anchor.setHours(h, m, 0, 0);

    // Build the insert payload — duration_months may not exist in all deployments
    // so we try with it first; if the column is missing the error will be shown to the user
    const bookingPayload = {
      student_id: studentRow?.id,
      tutor_id: tutorId,
      subject: selectedSubjects.join(", "),
      grade_level: student?.grade_level || tutor?.grade_levels?.[0],
      session_type: sessionType,
      hourly_rate: tutor?.hourly_rate,
      date_time: anchor.toISOString(),
      session_days: selectedDays,
      sessions_per_month: sessionsPerMonth,
      monthly_total: monthlyTotal,
      transport_fee: sessionType === "online" ? 0 : (tFee || 0),
      duration_months: months,
      total_sessions: totalSessions,
      grand_total: grandTotal,
    };

    let { error: bookingErr } = await supabase.from("bookings").insert([bookingPayload]);

    // If duration_months column doesn't exist yet, retry without it
    if (bookingErr?.message?.includes("duration_months")) {
      const { duration_months, ...payloadWithout } = bookingPayload;
      const retry = await supabase.from("bookings").insert([payloadWithout]);
      bookingErr = retry.error;
    }

    if (bookingErr) { setError(bookingErr.message); setLoading(false); return; }

    const { data: tutorUserRow } = await supabase.from("tutor_profiles").select("user_id").eq("id", tutorId).single();
    if (tutorUserRow?.user_id) {
      await supabase.from("notifications").insert([{
        user_id: tutorUserRow.user_id,
        type: "booking_request",
        title: "New booking request",
        body: `${student?.users?.full_name || "A student"} wants to book ${selectedSubjects.join(", ")}`,
      }]);
    }

    setSuccess(true);
    setLoading(false);
  };

  const stepInfo = [
    { icon: "📚", title: "What do you need help with?", subtitle: "Select one or more subjects" },
    { icon: "💻", title: "How will you meet?", subtitle: "Choose your session format" },
    { icon: "📅", title: "Which days work for you?", subtitle: "Each day = ~4 sessions/month" },
    { icon: "🕐", title: "What time each session?", subtitle: "Tutor's availability shown below" },
    { icon: "📆", title: "How long is your plan?", subtitle: "Choose number of months" },
  ];

  if (fetching) return (
    <main style={{ minHeight:"100vh", background:"#0A2A20", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <p style={{ color:"#fff", fontSize:15 }}>Loading tutor details…</p>
    </main>
  );

  if (success) return (
    <main style={{ minHeight:"100vh", background:"#0A2A20", display:"flex", alignItems:"center", justifyContent:"center", padding:24, position:"relative", overflow:"hidden" }}>
      <div style={{ position:"fixed",width:220,height:220,borderRadius:"50%",background:"#10b981",top:-60,left:-60,filter:"blur(60px)",opacity:0.18,pointerEvents:"none" }}/>
      <div style={{ position:"fixed",width:170,height:170,borderRadius:"50%",background:"#C9A25A",bottom:-60,right:-60,filter:"blur(60px)",opacity:0.16,pointerEvents:"none" }}/>
      <div style={{ width:"100%", maxWidth:420, textAlign:"center", position:"relative" }}>
        <div style={{ fontSize:80, marginBottom:20 }}>🎉</div>
        <h1 style={{ color:"#fff", fontSize:28, fontWeight:700, margin:"0 0 12px" }}>Booking Sent!</h1>
        <p style={{ color:"rgba(255,255,255,0.7)", fontSize:15, margin:"0 0 28px", lineHeight:1.6 }}>Your {months}-month plan has been sent to {tutor?.users?.full_name}. They'll confirm soon.</p>
        <div style={{ background:"linear-gradient(160deg, #0a3d2c 0%, #06231a 100%)", border:"1px solid rgba(255,255,255,0.12)", borderRadius:20, padding:"18px 20px", marginBottom:24, textAlign:"left", boxShadow:"0 20px 60px rgba(0,0,0,0.4)" }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
            <span style={{ fontSize:13, color:"rgba(255,255,255,0.7)" }}>Plan duration</span>
            <span style={{ fontSize:13, fontWeight:700, color:"#fff" }}>{months} month{months>1?"s":""}</span>
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
            <span style={{ fontSize:13, color:"rgba(255,255,255,0.7)" }}>Sessions</span>
            <span style={{ fontSize:13, fontWeight:700, color:"#fff" }}>{sessionsPerMonth}/month · {totalSessions} total</span>
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
            <span style={{ fontSize:13, color:"rgba(255,255,255,0.7)" }}>Days</span>
            <span style={{ fontSize:13, fontWeight:700, color:"#fff" }}>{selectedDays.join(", ")}</span>
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
            <span style={{ fontSize:13, color:"rgba(255,255,255,0.7)" }}>Monthly cost</span>
            <span style={{ fontSize:13, fontWeight:700, color:"#fff" }}>{monthlyTotal.toLocaleString()} ETB</span>
          </div>
          <div style={{ height:1, background:"rgba(255,255,255,0.15)", margin:"10px 0" }}/>
          <div style={{ display:"flex", justifyContent:"space-between" }}>
            <span style={{ fontSize:14, fontWeight:700, color:"rgba(255,255,255,0.9)" }}>Total ({months} mo)</span>
            <span style={{ fontSize:20, fontWeight:800, color:"#fff" }}>{grandTotal.toLocaleString()} ETB</span>
          </div>
        </div>
        <a href="/student-dashboard?tab=profile"
          style={{ display:"block", background:"#C9A25A", color:"#fff", borderRadius:14, padding:"16px", fontSize:16, fontWeight:700, textDecoration:"none", boxShadow:"0 4px 14px rgba(217,119,6,0.4)" }}>
          View My Lessons →
        </a>
      </div>
    </main>
  );

  return (
    <main style={{ minHeight:"100vh", background:"#0A2A20", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"24px 16px", fontFamily:"system-ui,sans-serif" }}>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        @keyframes drift{0%{transform:translateY(0)}50%{transform:translateY(-14px)}100%{transform:translateY(0)}}
        @keyframes twinkle{0%,100%{opacity:0.3}50%{opacity:0.8}}
        .slide-in{animation:fadeUp 0.4s ease both;}
      `}</style>

      {/* Decorative blobs */}
      <div style={{ position:"fixed",width:220,height:220,borderRadius:"50%",background:"#10b981",top:-60,left:-50,filter:"blur(60px)",opacity:0.18,pointerEvents:"none" }}/>
      <div style={{ position:"fixed",width:160,height:160,borderRadius:"50%",background:"#C9A25A",bottom:80,right:-40,filter:"blur(50px)",opacity:0.16,pointerEvents:"none" }}/>
      {["7%,55%","88%,38%","50%,4%","82%,72%"].map((pos,i)=>(
        <div key={i} style={{ position:"fixed",top:pos.split(",")[1],left:pos.split(",")[0],animation:`twinkle ${2+i*0.5}s ease-in-out infinite ${i*0.4}s`,fontSize:i%2===0?14:10,color:i%3===0?"#D97706":"rgba(255,255,255,0.6)",pointerEvents:"none" }}>★</div>
      ))}

      <div style={{ width:"100%", maxWidth:400 }}>
        {/* Back button */}
        <button onClick={() => window.history.back()}
          style={{ display:"flex",alignItems:"center",gap:8,background:"rgba(255,255,255,0.15)",border:"1px solid rgba(255,255,255,0.25)",borderRadius:30,padding:"8px 16px",color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer",marginBottom:20,backdropFilter:"blur(4px)" }}>
          ← Back
        </button>

        {/* Tutor header */}
        <div style={{ textAlign:"center", marginBottom:20 }}>
          <div style={{ width:64, height:64, borderRadius:"50%", background:"rgba(255,255,255,0.2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:28, fontWeight:700, color:"#fff", margin:"0 auto 10px" }}>
            {tutor?.users?.full_name?.charAt(0)}
          </div>
          <p style={{ color:"rgba(255,255,255,0.6)", fontSize:12, margin:"0 0 2px", textTransform:"uppercase", letterSpacing:0.5 }}>Booking with</p>
          <h2 style={{ color:"#fff", fontSize:20, fontWeight:700, margin:"0 0 4px", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
            {tutor?.users?.full_name}
            {tutor?.verified && <span title="Verified tutor" style={{ fontSize:16 }}>🛡️</span>}
          </h2>
          <p style={{ color:"rgba(255,255,255,0.55)", fontSize:13, margin:0 }}>{tutor?.hourly_rate} ETB/hr</p>
        </div>

        {/* Progress bar */}
        <div style={{ marginBottom:20 }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
            <p style={{ color:"rgba(255,255,255,0.65)", fontSize:12, margin:0 }}>Step {step+1} of {TOTAL_STEPS}</p>
            <p style={{ color:"rgba(255,255,255,0.65)", fontSize:12, margin:0 }}>{Math.round(((step+1)/TOTAL_STEPS)*100)}%</p>
          </div>
          <div style={{ background:"rgba(255,255,255,0.2)", borderRadius:10, height:5, overflow:"hidden" }}>
            <div style={{ background:"#fff", height:"100%", width:`${((step+1)/TOTAL_STEPS)*100}%`, borderRadius:10, transition:"width 0.4s ease" }}/>
          </div>
        </div>

        {/* Card */}
        <div className="slide-in" style={{ background:"linear-gradient(160deg, #0a3d2c 0%, #06231a 100%)", borderRadius:24, padding:"24px 20px", boxShadow:"0 30px 80px rgba(0,0,0,0.5)", position:"relative", overflow:"hidden" }}>
          <div style={{ position:"absolute",width:170,height:170,borderRadius:"50%",background:"#10b981",top:-50,left:-50,filter:"blur(50px)",opacity:0.25,pointerEvents:"none" }}/>
          <div style={{ position:"absolute",width:140,height:140,borderRadius:"50%",background:"#C9A25A",bottom:-40,right:-40,filter:"blur(50px)",opacity:0.2,pointerEvents:"none" }}/>
          <div style={{ textAlign:"center", marginBottom:20, position:"relative" }}>
            <div style={{ fontSize:40, marginBottom:10 }}>{stepInfo[step].icon}</div>
            <h3 style={{ fontSize:18, fontWeight:700, color:"#fff", margin:"0 0 4px" }}>{stepInfo[step].title}</h3>
            <p style={{ fontSize:13, color:"rgba(255,255,255,0.6)", margin:0 }}>{stepInfo[step].subtitle}</p>
          </div>

          {error && (
            <div style={{ background:"rgba(239,68,68,0.18)", border:"1px solid rgba(252,165,165,0.4)", borderRadius:10, padding:"10px 14px", marginBottom:14, position:"relative" }}>
              <p style={{ color:"#FCA5A5", fontSize:13, margin:0 }}>{error}</p>
            </div>
          )}

          {/* Step 0 — Subjects */}
          {step === 0 && (
            <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
              {tutor?.subjects?.map(s => (
                <button key={s} onClick={() => toggleSubject(s)}
                  style={{ padding:"10px 16px", borderRadius:20, border:`1.5px solid ${selectedSubjects.includes(s)?"#C9A25A":"rgba(255,255,255,0.2)"}`, background:selectedSubjects.includes(s)?"#C9A25A":"rgba(255,255,255,0.08)", color:"#fff", fontSize:13, fontWeight:500, cursor:"pointer", transition:"all 0.2s" }}>
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Step 1 — Session Type */}
          {step === 1 && (
            <div>
              {tutor?.sub_city && (
                <div style={{ background:"rgba(255,255,255,0.1)", borderRadius:10, padding:"10px 14px", marginBottom:16, display:"flex", gap:10, alignItems:"center" }}>
                  <span style={{ fontSize:16 }}>📍</span>
                  <div>
                    <p style={{ fontSize:13, fontWeight:600, color:"#fff", margin:0 }}>Tutor is in {tutor.sub_city} (Zone {tutor.zone})</p>
                    {student?.sub_city && <p style={{ fontSize:12, color:"rgba(255,255,255,0.6)", margin:"2px 0 0" }}>You are in {student.sub_city} (Zone {student.zone})</p>}
                  </div>
                </div>
              )}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                {[
                  { id:"online", label:"💻 Online", sub:"No transport fee" },
                  { id:"face_to_face", label:"📍 Face to Face", sub:`${tFee !== null ? tFee + " ETB transport" : "Transport fee applies"}` },
                ].map(opt => (
                  <button key={opt.id} onClick={() => setSessionType(opt.id)}
                    style={{ padding:"16px 12px", borderRadius:14, border:`2px solid ${sessionType===opt.id?"#C9A25A":"rgba(255,255,255,0.2)"}`, background:sessionType===opt.id?"#C9A25A":"rgba(255,255,255,0.08)", color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer", textAlign:"center", transition:"all 0.2s" }}>
                    <div>{opt.label}</div>
                    <div style={{ fontSize:11, opacity:0.75, marginTop:4, fontWeight:400 }}>{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2 — Days */}
          {step === 2 && (
            <div>
              {tutor?.availability && Object.keys(tutor.availability).filter(d => tutor.availability[d]).length > 0 && (
                <div style={{ background:"rgba(255,255,255,0.1)", borderRadius:10, padding:"10px 14px", marginBottom:14 }}>
                  <p style={{ fontSize:12, fontWeight:700, color:"#fff", margin:"0 0 8px" }}>Tutor available on:</p>
                  {Object.entries(tutor.availability).filter(([_,v])=>v).map(([day,times])=>(
                    <div key={day} style={{ display:"flex", justifyContent:"space-between", padding:"2px 0" }}>
                      <span style={{ fontSize:12, color:"rgba(255,255,255,0.75)" }}>{day}</span>
                      <span style={{ fontSize:12, color:"rgba(255,255,255,0.5)" }}>{times.from} — {times.to}</span>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                {WEEKDAYS.map(day => {
                  const active = selectedDays.includes(day);
                  const tutorAvail = tutor?.availability?.[day];
                  return (
                    <button key={day} onClick={() => toggleDay(day)}
                      style={{ padding:"9px 14px", borderRadius:20, border:`1.5px solid ${active?"#C9A25A":tutorAvail?"#D97706":"rgba(255,255,255,0.2)"}`, background:active?"#C9A25A":tutorAvail?"rgba(217,119,6,0.18)":"rgba(255,255,255,0.08)", color:active?"#fff":tutorAvail?"#FCD34D":"rgba(255,255,255,0.5)", fontSize:13, fontWeight:active?700:500, cursor:"pointer", transition:"all 0.18s" }}>
                      {day.slice(0,3)}{tutorAvail&&!active&&<span style={{ fontSize:9, marginLeft:4, opacity:0.8 }}>✓</span>}
                    </button>
                  );
                })}
              </div>
              {selectedDays.length > 0 && (
                <div style={{ marginTop:12, background:"rgba(16,185,129,0.15)", borderRadius:10, padding:"10px 14px" }}>
                  <p style={{ fontSize:13, color:"#6EE7B7", margin:0, fontWeight:600 }}>
                    {selectedDays.length} day{selectedDays.length>1?"s":""}/week = <strong>{sessionsPerMonth} sessions/month</strong>
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 3 — Time */}
          {step === 3 && (
            <div>
              <div style={{ display:"flex", alignItems:"center", border:"1px solid rgba(255,255,255,0.15)", borderRadius:12, padding:"14px 16px", gap:12, background:"rgba(255,255,255,0.92)" }}>
                <span style={{ fontSize:22 }}>🕐</span>
                <div>
                  <p style={{ fontSize:11, color:"#888", margin:"0 0 4px", textTransform:"uppercase", letterSpacing:0.5 }}>Session time</p>
                  <input type="time" value={time} onChange={e => setTime(e.target.value)}
                    style={{ border:"none", outline:"none", fontSize:18, fontWeight:600, color:"#064E3B", background:"transparent" }}/>
                </div>
              </div>
              <p style={{ fontSize:12, color:"rgba(255,255,255,0.5)", margin:"10px 0 0", textAlign:"center" }}>This time applies to all your selected days each week</p>
            </div>
          )}

          {/* Step 4 — Duration */}
          {step === 4 && (
            <div>
              <p style={{ fontSize:13, color:"rgba(255,255,255,0.6)", margin:"0 0 16px" }}>How many months do you want to commit to?</p>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginBottom:20 }}>
                {MONTH_OPTIONS.map(m => (
                  <button key={m} onClick={() => setMonths(m)}
                    style={{ padding:"16px 8px", borderRadius:14, border:`2px solid ${months===m?"#C9A25A":"rgba(255,255,255,0.2)"}`, background:months===m?"#C9A25A":"rgba(255,255,255,0.08)", color:"#fff", fontSize:14, fontWeight:700, cursor:"pointer", textAlign:"center", transition:"all 0.2s" }}>
                    {m} mo{m===1?"":"s"}
                  </button>
                ))}
              </div>

              <div style={{ background:"rgba(255,255,255,0.08)", border:"1px solid rgba(255,255,255,0.12)", borderRadius:14, padding:"16px 18px" }}>
                <p style={{ color:"rgba(255,255,255,0.6)", fontSize:11, textTransform:"uppercase", letterSpacing:0.5, margin:"0 0 12px" }}>Your Plan Summary</p>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                  <span style={{ color:"rgba(255,255,255,0.7)", fontSize:13 }}>{sessionsPerMonth} sessions × {tutor?.hourly_rate} ETB</span>
                  <span style={{ color:"#fff", fontSize:13, fontWeight:600 }}>{monthlyTuition.toLocaleString()} ETB/mo</span>
                </div>
                {sessionType === "face_to_face" && tFee !== null && (
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                    <span style={{ color:"rgba(255,255,255,0.7)", fontSize:13 }}>Transport fee</span>
                    <span style={{ color:"#D97706", fontSize:13, fontWeight:600 }}>{tFee} ETB/mo</span>
                  </div>
                )}
                {sessionType === "online" && (
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                    <span style={{ color:"rgba(255,255,255,0.7)", fontSize:13 }}>Transport fee</span>
                    <span style={{ color:"#6EE7B7", fontSize:13, fontWeight:600 }}>0 ETB</span>
                  </div>
                )}
                <div style={{ height:1, background:"rgba(255,255,255,0.15)", margin:"10px 0" }}/>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                  <span style={{ color:"rgba(255,255,255,0.85)", fontSize:13, fontWeight:600 }}>{monthlyTotal.toLocaleString()} ETB/month × {months}</span>
                  <span style={{ color:"#fff", fontSize:18, fontWeight:800 }}>{grandTotal.toLocaleString()} ETB</span>
                </div>
                <p style={{ color:"rgba(255,255,255,0.4)", fontSize:11, margin:"4px 0 0" }}>
                  {totalSessions} total sessions · {(grandTotal/totalSessions).toFixed(0)} ETB each
                </p>
              </div>
            </div>
          )}

          {/* Nav buttons */}
          <div style={{ display:"flex", gap:10, marginTop:22, position:"relative" }}>
            {step > 0 && (
              <button onClick={() => { setStep(s=>s-1); setError(""); }}
                style={{ flex:1, background:"rgba(255,255,255,0.1)", color:"rgba(255,255,255,0.75)", border:"1px solid rgba(255,255,255,0.2)", borderRadius:12, padding:"13px", fontSize:14, fontWeight:500, cursor:"pointer" }}>
                ← Back
              </button>
            )}
            <button onClick={next} disabled={loading}
              style={{ flex:2, background:loading?"rgba(201,162,90,0.5)":"#C9A25A", color:"#fff", border:"none", borderRadius:12, padding:"13px", fontSize:15, fontWeight:700, cursor:loading?"not-allowed":"pointer", transition:"background 0.2s", boxShadow:"0 4px 14px rgba(217,119,6,0.4)" }}>
              {loading ? "Sending…" : step === 4 ? `Confirm — ${grandTotal.toLocaleString()} ETB` : "Next →"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={<p style={{ textAlign:"center", marginTop:80, color:"#888" }}>Loading…</p>}>
      <BookingForm />
    </Suspense>
  );
}
