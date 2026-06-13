"use client";
import { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import { useRouter } from "next/navigation";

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

const STATUS_CONFIG = {
  pending:   { label:"Pending",   bg:"#FFF8EC", color:"#B45309", dot:"#F59E0B" },
  confirmed: { label:"Confirmed", bg:"#ECFDF5", color:"#065F46", dot:"#10B981" },
  completed: { label:"Done",      bg:"#F0F9FF", color:"#0369A1", dot:"#38BCD8" },
  cancelled: { label:"Declined",  bg:"#FFF1F2", color:"#9F1239", dot:"#F43F5E" },
};

function Avatar({ name, size = 44, fontSize = 16 }) {
  const initials = name?.split(" ").slice(0,2).map(w => w[0]).join("") ?? "?";
  const hue = name ? [...name].reduce((a,c) => a + c.charCodeAt(0), 0) % 360 : 160;
  return (
    <div style={{ width:size, height:size, borderRadius:"50%", background:`hsl(${hue},45%,30%)`, display:"flex", alignItems:"center", justifyContent:"center", fontSize, fontWeight:700, color:"#fff", letterSpacing:0.5, flexShrink:0, userSelect:"none" }}>
      {initials}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div style={{ background:"#fff", borderRadius:16, padding:20, marginBottom:12 }}>
      {[80,55,100,40].map((w,i) => (
        <div key={i} style={{ height:12, width:`${w}%`, background:"#f3f4f6", borderRadius:6, marginBottom:10, animation:"shimmer 1.4s ease-in-out infinite" }}/>
      ))}
    </div>
  );
}

function StarRating({ score }) {
  return (
    <span style={{ display:"inline-flex", gap:1 }}>
      {[1,2,3,4,5].map(i => (
        <span key={i} style={{ color: i <= score ? "#F59E0B" : "#E5E7EB", fontSize:11 }}>★</span>
      ))}
    </span>
  );
}

export default function StudentDashboard() {
  const [activeTab, setActiveTab] = useState("find");
  const [bookingTab, setBookingTab] = useState("upcoming");
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [myBookings, setMyBookings] = useState([]);
  const [student, setStudent] = useState(null);
  const [user, setUser] = useState(null);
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
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const filteredTutors = tutors.filter(t => {
    const matchesSearch = !search || t.users?.full_name?.toLowerCase().includes(search.toLowerCase());
    const matchesSubject = !selectedSubject || selectedSubject === "All" || t.subjects?.includes(selectedSubject);
    return matchesSearch && matchesSubject;
  });

  const upcomingBookings = myBookings.filter(b => b.status === "pending" || b.status === "confirmed");
  const previousBookings = myBookings.filter(b => b.status === "completed" || b.status === "cancelled");
  const displayBookings = bookingTab === "upcoming" ? upcomingBookings : previousBookings;

  const firstName = user?.full_name?.split(" ")[0] ?? "";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <main style={{ minHeight:"100vh", background:"#F7F8FA", fontFamily:"system-ui,sans-serif", paddingBottom:80 }}>

      <style>{`
        *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        @keyframes shimmer{0%,100%{opacity:1}50%{opacity:0.4}}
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

      {/* Header */}
      <div style={{ background:"#064E3B", padding:"20px 20px 72px", position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", inset:0, backgroundImage:"radial-gradient(circle at 70% 20%, rgba(255,255,255,0.04) 0%, transparent 60%)", pointerEvents:"none" }}/>
        <div style={{ position:"absolute", bottom:-1, left:0, right:0, height:32, background:"#F7F8FA", borderRadius:"24px 24px 0 0" }}/>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", position:"relative" }}>
          <div>
            <p style={{ color:"rgba(255,255,255,0.5)", fontSize:12, fontWeight:500, margin:"0 0 4px", letterSpacing:0.5, textTransform:"uppercase" }}>{greeting}</p>
            <h1 style={{ color:"#fff", fontSize:24, fontWeight:700, margin:"0 0 6px", letterSpacing:-0.5 }}>{firstName} 👋</h1>
            <p style={{ color:"rgba(255,255,255,0.45)", fontSize:13, margin:0 }}>
              {upcomingBookings.length > 0 ? `${upcomingBookings.length} upcoming lesson${upcomingBookings.length > 1 ? "s" : ""}` : "Ready to learn something new?"}
            </p>
          </div>
          {!loading && <Avatar name={user?.full_name} size={46} fontSize={17}/>}
        </div>
      </div>

      <div style={{ padding:"0 16px", marginTop:-40, position:"relative" }}>

        {/* Tab switcher */}
        <div style={{ background:"#fff", borderRadius:16, padding:5, display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:4, boxShadow:"0 4px 20px rgba(0,0,0,0.08)", marginBottom:20 }} className="fade-up">
          {[
            { id:"find", label:"Find", icon:"🔍" },
            { id:"bookings", label:"Lessons", icon:"📅" },
            { id:"profile", label:"Profile", icon:"👤" },
          ].map(tab => (
            <button key={tab.id} className="tab-btn" onClick={() => setActiveTab(tab.id)}
              style={{ padding:"9px 6px", borderRadius:12, border:"none", background:activeTab===tab.id?"#064E3B":"transparent", color:activeTab===tab.id?"#fff":"#9CA3AF", fontSize:12, fontWeight:600, cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
              <span style={{ fontSize:17 }}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* FIND TUTORS */}
        {activeTab === "find" && (
          <div className="fade-up">
            <div style={{ display:"flex", alignItems:"center", background:"#fff", borderRadius:14, padding:"13px 16px", marginBottom:12, gap:10, boxShadow:"0 2px 10px rgba(0,0,0,0.05)", border:"1.5px solid #F0F0F5" }}>
              <span style={{ color:"#9CA3AF" }}>🔍</span>
              <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tutors by name…"
                style={{ border:"none", outline:"none", fontSize:14, width:"100%", color:"#111", background:"transparent" }}/>
              {search && <button onClick={() => setSearch("")} style={{ background:"none", border:"none", cursor:"pointer", color:"#9CA3AF", fontSize:18, padding:0 }}>×</button>}
            </div>

            <div style={{ display:"flex", gap:8, overflowX:"auto", paddingBottom:4, marginBottom:16 }}>
              {SUBJECTS.map(s => {
                const active = selectedSubject === s.name || (s.name === "All" && !selectedSubject);
                return (
                  <button key={s.name} className="pill-btn" onClick={() => setSelectedSubject(s.name === "All" ? "" : s.name)}
                    style={{ display:"flex", alignItems:"center", gap:6, padding:"8px 14px", borderRadius:30, border:`1.5px solid ${active?"#064E3B":"#E5E7EB"}`, background:active?"#064E3B":"#fff", color:active?"#fff":"#6B7280", fontSize:12, fontWeight:600, cursor:"pointer", whiteSpace:"nowrap", flexShrink:0 }}>
                    <span style={{ fontFamily:"monospace", fontSize:13 }}>{s.icon}</span>
                    {s.name}
                  </button>
                );
              })}
            </div>

            <p style={{ fontSize:12, color:"#9CA3AF", fontWeight:500, margin:"0 0 12px", letterSpacing:0.3, textTransform:"uppercase" }}>
              {loading ? "Loading…" : `${filteredTutors.length} tutor${filteredTutors.length !== 1 ? "s" : ""} available`}
            </p>

            {loading && [1,2,3].map(i => <SkeletonCard key={i}/>)}

            {!loading && filteredTutors.length === 0 && (
              <div style={{ textAlign:"center", padding:"48px 24px" }}>
                <div style={{ width:64, height:64, borderRadius:"50%", background:"#F3F4F6", display:"flex", alignItems:"center", justifyContent:"center", fontSize:28, margin:"0 auto 16px" }}>🔍</div>
                <p style={{ color:"#374151", fontWeight:600, fontSize:15, margin:"0 0 6px" }}>No tutors found</p>
                <p style={{ color:"#9CA3AF", fontSize:13, margin:"0 0 16px" }}>Try a different subject or clear your search</p>
                <button onClick={() => { setSearch(""); setSelectedSubject(""); }}
                  style={{ background:"#064E3B", color:"#fff", border:"none", borderRadius:10, padding:"10px 22px", fontSize:13, fontWeight:600, cursor:"pointer" }}>
                  Clear filters
                </button>
              </div>
            )}

            {!loading && filteredTutors.map((tutor, i) => {
              const ratings = tutor.ratings ?? [];
              const avgRating = ratings.length ? (ratings.reduce((s,r) => s+r.score, 0) / ratings.length) : null;
              const topReview = ratings.find(r => r.feedback_text);
              return (
                <div key={tutor.id} className="card" style={{ background:"#fff", borderRadius:18, padding:"18px", marginBottom:12, boxShadow:"0 2px 10px rgba(0,0,0,0.05)" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:14, marginBottom:14 }}>
                    <Avatar name={tutor.users?.full_name} size={50} fontSize={18}/>
                    <div style={{ flex:1 }}>
                      <p style={{ fontWeight:700, fontSize:15, color:"#111", margin:"0 0 4px" }}>{tutor.users?.full_name}</p>
                      <div style={{ display:"flex", flexWrap:"wrap", gap:5 }}>
                        {tutor.subjects?.slice(0,3).map(s => (
                          <span key={s} style={{ background:"#F0FDF4", color:"#166534", borderRadius:6, padding:"2px 8px", fontSize:11, fontWeight:600 }}>{s}</span>
                        ))}
                      </div>
                    </div>
                    <div style={{ textAlign:"right", flexShrink:0 }}>
                      <p style={{ fontSize:16, fontWeight:700, color:"#064E3B", margin:"0 0 3px" }}>{tutor.hourly_rate} <span style={{ fontSize:11, fontWeight:500, color:"#9CA3AF" }}>ETB/hr</span></p>
                      {avgRating !== null && (
                        <div style={{ display:"flex", alignItems:"center", gap:4, justifyContent:"flex-end" }}>
                          <StarRating score={Math.round(avgRating)}/>
                          <span style={{ fontSize:11, color:"#9CA3AF", fontWeight:500 }}>{avgRating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <p style={{ fontSize:13, color:"#6B7280", margin:"0 0 12px", lineHeight:1.6, display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{tutor.bio}</p>

                  <div style={{ display:"flex", gap:5, flexWrap:"wrap", marginBottom:14 }}>
                    {tutor.grade_levels?.slice(0,4).map(g => (
                      <span key={g} style={{ background:"#F9FAFB", color:"#6B7280", border:"1px solid #E5E7EB", borderRadius:6, padding:"3px 8px", fontSize:11, fontWeight:500 }}>{g}</span>
                    ))}
                    {tutor.grade_levels?.length > 4 && (
                      <span style={{ background:"#F9FAFB", color:"#9CA3AF", border:"1px solid #E5E7EB", borderRadius:6, padding:"3px 8px", fontSize:11 }}>+{tutor.grade_levels.length-4}</span>
                    )}
                  </div>

                  {topReview && (
                    <div style={{ background:"#FAFAFA", borderRadius:10, padding:"10px 12px", marginBottom:14, borderLeft:"3px solid #064E3B" }}>
                      <StarRating score={topReview.score}/>
                      <p style={{ fontSize:12, color:"#6B7280", margin:"4px 0 0", fontStyle:"italic", lineHeight:1.5 }}>"{topReview.feedback_text}"</p>
                    </div>
                  )}

                  <div style={{ display:"flex", gap:8 }}>
                    <a href={`/tutor-profile/${tutor.id}`}
                      style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", background:"#F9FAFB", color:"#374151", borderRadius:10, padding:"11px", fontSize:13, fontWeight:600, textDecoration:"none", border:"1px solid #E5E7EB" }}>
                      View Profile
                    </a>
                    <a href={`/booking?tutorId=${tutor.id}`}
                      className="btn-primary"
                      style={{ flex:2, display:"flex", alignItems:"center", justifyContent:"center", background:"#064E3B", color:"#fff", borderRadius:10, padding:"11px", fontSize:13, fontWeight:600, textDecoration:"none", gap:6 }}>
                      Book Session →
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* MY LESSONS */}
        {activeTab === "bookings" && (
          <div className="fade-up">
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
              {[
                { label:"Upcoming", value:upcomingBookings.length, icon:"📅", accent:"#064E3B" },
                { label:"Completed", value:previousBookings.filter(b=>b.status==="completed").length, icon:"✅", accent:"#0369A1" },
              ].map(stat => (
                <div key={stat.label} style={{ background:"#fff", borderRadius:14, padding:"16px", boxShadow:"0 2px 8px rgba(0,0,0,0.05)", display:"flex", alignItems:"center", gap:12 }}>
                  <div style={{ width:42, height:42, borderRadius:12, background:`${stat.accent}12`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20 }}>{stat.icon}</div>
                  <div>
                    <p style={{ fontSize:22, fontWeight:700, color:stat.accent, margin:0, lineHeight:1 }}>{stat.value}</p>
                    <p style={{ fontSize:11, color:"#9CA3AF", margin:"3px 0 0", fontWeight:500 }}>{stat.label}</p>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display:"flex", background:"#fff", borderRadius:12, padding:4, gap:4, marginBottom:16, boxShadow:"0 2px 8px rgba(0,0,0,0.05)" }}>
              {[
                { id:"upcoming", label:`Upcoming (${upcomingBookings.length})` },
                { id:"previous", label:`History (${previousBookings.length})` },
              ].map(t => (
                <button key={t.id} className="tab-btn" onClick={() => setBookingTab(t.id)}
                  style={{ flex:1, padding:"9px", borderRadius:10, border:"none", background:bookingTab===t.id?"#064E3B":"transparent", color:bookingTab===t.id?"#fff":"#9CA3AF", fontSize:13, fontWeight:600, cursor:"pointer" }}>
                  {t.label}
                </button>
              ))}
            </div>

            {displayBookings.length === 0 && (
              <div style={{ textAlign:"center", padding:"48px 24px" }}>
                <div style={{ width:64, height:64, borderRadius:"50%", background:"#F3F4F6", display:"flex", alignItems:"center", justifyContent:"center", fontSize:28, margin:"0 auto 16px" }}>
                  {bookingTab === "upcoming" ? "📭" : "🕐"}
                </div>
                <p style={{ color:"#374151", fontWeight:600, fontSize:15, margin:"0 0 6px" }}>
                  {bookingTab === "upcoming" ? "No upcoming lessons" : "No lesson history yet"}
                </p>
                <p style={{ color:"#9CA3AF", fontSize:13, margin:"0 0 16px" }}>
                  {bookingTab === "upcoming" ? "Book a session to get started" : "Completed lessons will appear here"}
                </p>
                {bookingTab === "upcoming" && (
                  <button onClick={() => setActiveTab("find")}
                    style={{ background:"#064E3B", color:"#fff", border:"none", borderRadius:10, padding:"10px 22px", fontSize:13, fontWeight:600, cursor:"pointer" }}>
                    Find a Tutor
                  </button>
                )}
              </div>
            )}

            {displayBookings.map((booking, i) => {
              const cfg = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;
              const subjectClean = booking.subject?.replace(/^DECLINED:\s*/i, "").split(",")[0];
              const declineReason = booking.status === "cancelled" && booking.subject?.match(/^DECLINED:\s*/i)
                ? booking.subject.replace(/^DECLINED:\s*/i, "") : null;
              const date = new Date(booking.date_time);
              return (
                <div key={booking.id} className="card" style={{ background:"#fff", borderRadius:18, padding:"18px", marginBottom:12, boxShadow:"0 2px 10px rgba(0,0,0,0.05)" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
                    <span style={{ background:"#F0FDF4", color:"#166534", borderRadius:8, padding:"5px 12px", fontSize:12, fontWeight:700, letterSpacing:0.3 }}>
                      {subjectClean}
                    </span>
                    <span style={{ display:"flex", alignItems:"center", gap:5, background:cfg.bg, color:cfg.color, borderRadius:20, padding:"4px 10px", fontSize:11, fontWeight:600 }}>
                      <span style={{ width:6, height:6, borderRadius:"50%", background:cfg.dot, display:"inline-block" }}/>
                      {cfg.label}
                    </span>
                  </div>

                  <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:10 }}>
                    <div style={{ width:42, height:42, borderRadius:12, background:"#F0FDF4", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                      <span style={{ fontSize:10, fontWeight:700, color:"#166534", textTransform:"uppercase", lineHeight:1 }}>{date.toLocaleString("en-US",{month:"short"})}</span>
                      <span style={{ fontSize:20, fontWeight:700, color:"#064E3B", lineHeight:1.1 }}>{date.getDate()}</span>
                    </div>
                    <div>
                      <p style={{ fontWeight:600, fontSize:14, color:"#111", margin:"0 0 2px" }}>
                        {date.toLocaleString("en-US",{ weekday:"long" })} · {date.toLocaleString("en-US",{ hour:"2-digit", minute:"2-digit" })}
                      </p>
                      <p style={{ fontSize:13, color:"#6B7280", margin:0 }}>with {booking.tutor_profiles?.users?.full_name}</p>
                    </div>
                  </div>

                  <p style={{ fontSize:12, color:"#9CA3AF", margin:"0 0 12px", display:"flex", alignItems:"center", gap:6 }}>
                    <span>{booking.session_type === "face_to_face" ? "📍" : "💻"}</span>
                    {booking.session_type === "face_to_face" ? "In-person session" : "Online session"}
                  </p>

                  {declineReason && (
                    <div style={{ background:"#FFF1F2", border:"1px solid #FECDD3", borderRadius:10, padding:"10px 12px", marginBottom:12 }}>
                      <p style={{ fontSize:12, color:"#9F1239", margin:0, fontWeight:500 }}>Reason: {declineReason}</p>
                    </div>
                  )}

                  {booking.status === "confirmed" && (
                    <button className="btn-primary"
                      style={{ width:"100%", background:"#064E3B", color:"#fff", border:"none", borderRadius:12, padding:"13px", fontSize:14, fontWeight:700, cursor:"pointer", letterSpacing:0.3 }}>
                      Start Lesson →
                    </button>
                  )}
                  {booking.status === "completed" && (
                    <a href={`/rating?bookingId=${booking.id}`} className="btn-primary"
                      style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, width:"100%", background:"#FEF3C7", color:"#92400E", borderRadius:12, padding:"13px", fontSize:13, fontWeight:700, textDecoration:"none", boxSizing:"border-box" }}>
                      ⭐ Rate this session
                    </a>
                  )}
                  {booking.status === "pending" && (
                    <p style={{ fontSize:12, color:"#B45309", textAlign:"center", margin:0, fontWeight:500, background:"#FFF8EC", borderRadius:10, padding:"10px" }}>
                      Waiting for tutor confirmation
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* PROFILE */}
        {activeTab === "profile" && (
          <div className="fade-up">
            <div style={{ background:"#064E3B", borderRadius:20, padding:"24px 20px", marginBottom:16, position:"relative", overflow:"hidden" }}>
              <div style={{ position:"absolute", top:-20, right:-20, width:100, height:100, borderRadius:"50%", background:"rgba(255,255,255,0.05)", pointerEvents:"none" }}/>
              <div style={{ display:"flex", alignItems:"center", gap:16 }}>
                <Avatar name={user?.full_name} size={60} fontSize={22}/>
                <div>
                  <p style={{ fontWeight:700, fontSize:18, color:"#fff", margin:"0 0 4px" }}>{user?.full_name}</p>
                  <p style={{ fontSize:13, color:"rgba(255,255,255,0.5)", margin:"0 0 8px" }}>{user?.phone_number}</p>
                  <span style={{ background:"rgba(255,255,255,0.12)", color:"rgba(255,255,255,0.8)", borderRadius:20, padding:"4px 12px", fontSize:12, fontWeight:600 }}>
                    Student · {student?.grade_level}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ background:"#fff", borderRadius:18, overflow:"hidden", marginBottom:16, boxShadow:"0 2px 10px rgba(0,0,0,0.05)" }}>
              {[
                { icon:"🎂", label:"Age", value:student?.age ? `${student.age} years old` : null },
                { icon:"🏫", label:"School", value:student?.school_name },
                { icon:"👨‍👩‍👧", label:"Parent / Guardian", value:student?.parent_name },
                { icon:"📱", label:"Parent's phone", value:student?.parent_phone },
              ].map((item, i, arr) => (
                <div key={i} style={{ display:"flex", alignItems:"center", padding:"14px 18px", borderBottom: i < arr.length-1 ? "1px solid #F3F4F6" : "none" }}>
                  <span style={{ fontSize:18, marginRight:14, width:24, textAlign:"center" }}>{item.icon}</span>
                  <p style={{ fontSize:13, color:"#9CA3AF", margin:0, flex:1 }}>{item.label}</p>
                  <p style={{ fontSize:13, color:"#111", fontWeight:500, margin:0, textAlign:"right" }}>{item.value ?? "—"}</p>
                </div>
              ))}
            </div>

            <div style={{ background:"#fff", borderRadius:18, padding:"18px", marginBottom:16, boxShadow:"0 2px 10px rgba(0,0,0,0.05)" }}>
              <p style={{ fontSize:13, fontWeight:700, color:"#374151", margin:"0 0 12px", textTransform:"uppercase", letterSpacing:0.5 }}>My Subjects</p>
              <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                {student?.subjects?.length
                  ? student.subjects.map(s => (
                      <span key={s} style={{ background:"#F0FDF4", color:"#166534", border:"1.5px solid #D1FAE5", borderRadius:20, padding:"7px 16px", fontSize:13, fontWeight:600 }}>{s}</span>
                    ))
                  : <p style={{ fontSize:13, color:"#9CA3AF", margin:0 }}>No subjects added yet</p>
                }
              </div>
            </div>

            <button
              style={{ width:"100%", background:"#fff", color:"#EF4444", border:"1.5px solid #FEE2E2", borderRadius:14, padding:"14px", fontSize:14, fontWeight:600, cursor:"pointer", boxShadow:"0 2px 8px rgba(0,0,0,0.04)" }}
              onClick={() => { localStorage.clear(); window.location.href="/login"; }}>
              Sign Out
            </button>
          </div>
        )}
      </div>

      {/* Bottom nav */}
      <div style={{ position:"fixed", bottom:0, left:0, right:0, background:"#fff", borderTop:"1px solid #F3F4F6", padding:"10px 0 14px", display:"flex", justifyContent:"space-around", boxShadow:"0 -4px 20px rgba(0,0,0,0.06)", zIndex:100 }}>
        {[
          { id:"find", icon:"🔍", label:"Find" },
          { id:"bookings", icon:"📅", label:"Lessons" },
          { id:"profile", icon:"👤", label:"Profile" },
        ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:3, background:"none", border:"none", cursor:"pointer", padding:"4px 20px", position:"relative" }}>
            <span style={{ fontSize:21, filter: activeTab===tab.id ? "none" : "grayscale(1) opacity(0.5)" }}>{tab.icon}</span>
            <span style={{ fontSize:11, color:activeTab===tab.id?"#064E3B":"#9CA3AF", fontWeight:activeTab===tab.id?700:400 }}>{tab.label}</span>
            {activeTab === tab.id && (
              <div style={{ position:"absolute", top:-10, left:"50%", transform:"translateX(-50%)", width:28, height:3, background:"#064E3B", borderRadius:"0 0 3px 3px" }}/>
            )}
          </button>
        ))}
      </div>

    </main>
  );
}