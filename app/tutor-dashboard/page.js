"use client";
import { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SUBJECTS = ["Math", "English", "Physics", "Chemistry", "Biology", "History", "Geography"];
const GRADES = ["Grade 1","Grade 2","Grade 3","Grade 4","Grade 5","Grade 6","Grade 7","Grade 8","Grade 9","Grade 10","Grade 11","Grade 12"];

export default function TutorDashboard() {
  const [profile, setProfile] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("profile");
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editRate, setEditRate] = useState("");
  const [editSubjects, setEditSubjects] = useState([]);
  const [editGrades, setEditGrades] = useState([]);
  const [error, setError] = useState("");
  const [bookings, setBookings] = useState([]);
  const [declineId, setDeclineId] = useState(null);
  const [declineReason, setDeclineReason] = useState("");
  const [editingAvailability, setEditingAvailability] = useState(false);
  const [availability, setAvailability] = useState({});
  const [ratings, setRatings] = useState([]);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      const userId = localStorage.getItem("user_id");
      const { data: userData } = await supabase.from("users").select("*").eq("id", userId).single();
      const { data: profileData } = await supabase.from("tutor_profiles").select("*").eq("user_id", userId).single();
      setUser(userData);
      setProfile(profileData);
      const { data: bookingsData } = await supabase
        .from("bookings").select("*, students(*, users(full_name))").eq("tutor_id", profileData?.id).order("date_time", { ascending: true });
      setBookings(bookingsData || []);
      const { data: ratingsData } = await supabase
        .from("ratings").select("score, feedback_text, created_at, students(users(full_name))").eq("tutor_id", profileData?.id).order("created_at", { ascending: false });
      setRatings(ratingsData || []);
      setLoading(false);
    };
    fetchProfile();
  }, []);

  const avgRating = ratings.length ? (ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length).toFixed(1) : null;
  const pendingCount = bookings.filter(b => b.status === "pending").length;

  const startEditing = () => {
    setEditName(user?.full_name || "");
    setEditPhone(user?.phone_number || "");
    setEditBio(profile?.bio || "");
    setEditRate(profile?.hourly_rate || "");
    setEditSubjects(profile?.subjects || []);
    setEditGrades(profile?.grade_levels || []);
    setEditing(true);
    setError("");
  };

  const handleSaveAll = async () => {
    const nameParts = editName.trim().split(" ").filter(Boolean);
    if (nameParts.length < 2) { setError("Please enter full name including father's name."); return; }
    const nameRegex = /^[a-zA-ZÀ-ÿ\u1200-\u137F\s]+$/;
    if (!nameRegex.test(editName.trim())) { setError("Name must contain letters only."); return; }
    if (editPhone.length !== 10) { setError("Phone must be exactly 10 digits."); return; }
    if (editBio.trim().length < 50) { setError("Bio must be at least 50 characters."); return; }
    if (!editRate || editRate <= 0) { setError("Please enter a valid hourly rate."); return; }

    const userId = localStorage.getItem("user_id");
    await supabase.from("users").update({ full_name: editName.trim(), phone_number: editPhone }).eq("id", userId);
    await supabase.from("tutor_profiles").update({ bio: editBio.trim(), hourly_rate: parseFloat(editRate), subjects: editSubjects, grade_levels: editGrades }).eq("user_id", userId);

    setUser({ ...user, full_name: editName.trim(), phone_number: editPhone });
    setProfile({ ...profile, bio: editBio.trim(), hourly_rate: parseFloat(editRate), subjects: editSubjects, grade_levels: editGrades });
    setEditing(false);
    setError("");
  };

  const toggleEditSubject = (s) => setEditSubjects(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  const toggleEditGrade = (g) => setEditGrades(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]);

  const handleBookingAction = async (bookingId, newStatus) => {
    const { error } = await supabase.from("bookings").update({ status: newStatus }).eq("id", bookingId);
    if (!error && newStatus === "completed") {
      const newJobs = (profile?.total_jobs_completed ?? 0) + 1;
      const newRank = (profile?.rank_score ?? 0) + 10;
      await supabase.from("tutor_profiles").update({ total_jobs_completed: newJobs, rank_score: newRank }).eq("id", profile?.id);
      setProfile({ ...profile, total_jobs_completed: newJobs, rank_score: newRank });
    }
    if (!error) setBookings(bookings.map(b => b.id === bookingId ? { ...b, status: newStatus } : b));
  };

  const handleDecline = async (bookingId) => {
    if (!declineReason.trim()) { alert("Please enter a reason."); return; }
    const { error } = await supabase.from("bookings").update({ status: "cancelled", subject: `DECLINED: ${declineReason}` }).eq("id", bookingId);
    if (!error) { setBookings(bookings.map(b => b.id === bookingId ? { ...b, status: "cancelled" } : b)); setDeclineId(null); setDeclineReason(""); }
  };

  const handleAvailabilityUpdate = async () => {
    const { error } = await supabase.from("tutor_profiles").update({ availability }).eq("user_id", localStorage.getItem("user_id"));
    if (!error) { setProfile({ ...profile, availability }); setEditingAvailability(false); }
  };

  const toggleDay = (day) => setAvailability(prev => ({ ...prev, [day]: prev[day] ? undefined : { from: "08:00", to: "17:00" } }));

  if (loading) return (
    <main style={{ minHeight:"100vh", background:"#F5ECD7", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <p style={{ color:"#064E3B" }}>Loading...</p>
    </main>
  );

  return (
    <main style={{ minHeight:"100vh", background:"#F5ECD7", paddingBottom:80, position:"relative", overflow:"hidden" }}>

      <style>{`
        @keyframes float1{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-18px) rotate(5deg)}}
        @keyframes float2{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-12px) rotate(-6deg)}}
        @keyframes float3{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-20px) rotate(8deg)}}
        @keyframes float4{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-10px) rotate(-4deg)}}
        @keyframes twinkle{0%,100%{opacity:0.15}50%{opacity:0.5}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        .fade-up{animation:fadeUp 0.5s ease forwards;}
        .fade-up-2{animation:fadeUp 0.5s ease 0.1s forwards;opacity:0;}
        .fade-up-3{animation:fadeUp 0.5s ease 0.2s forwards;opacity:0;}
      `}</style>

      {/* Floating background elements */}
      <div style={{ position:"fixed",top:"5%",left:"3%",animation:"float1 5s ease-in-out infinite",opacity:0.12,pointerEvents:"none",filter:"blur(1px)" }}>
        <svg width="36" height="44" viewBox="0 0 36 44" fill="none">
          <rect x="4" y="2" width="28" height="40" rx="4" fill="#064E3B"/>
          <rect x="4" y="2" width="6" height="40" rx="2" fill="#043D2E"/>
          <line x1="12" y1="12" x2="28" y2="12" stroke="#F5ECD7" strokeWidth="1.5"/>
          <line x1="12" y1="18" x2="28" y2="18" stroke="#F5ECD7" strokeWidth="1.5"/>
          <line x1="12" y1="24" x2="22" y2="24" stroke="#F5ECD7" strokeWidth="1.5"/>
        </svg>
      </div>
      <div style={{ position:"fixed",top:"12%",right:"4%",animation:"float2 4s ease-in-out infinite 1s",opacity:0.12,pointerEvents:"none",filter:"blur(1px)" }}>
        <svg width="12" height="48" viewBox="0 0 12 48">
          <rect x="2" y="4" width="8" height="36" rx="2" fill="#D97706"/>
          <polygon points="2,40 10,40 6,48" fill="#F5ECD7"/>
          <rect x="2" y="4" width="8" height="6" rx="1" fill="#064E3B"/>
        </svg>
      </div>
      <div style={{ position:"fixed",top:"35%",left:"2%",animation:"float3 6s ease-in-out infinite 0.5s",opacity:0.1,pointerEvents:"none",filter:"blur(1px)" }}>
        <svg width="14" height="60" viewBox="0 0 14 60">
          <rect x="1" y="1" width="12" height="58" rx="2" fill="#064E3B"/>
          <line x1="1" y1="10" x2="6" y2="10" stroke="#F5ECD7" strokeWidth="1"/>
          <line x1="1" y1="20" x2="8" y2="20" stroke="#F5ECD7" strokeWidth="1"/>
          <line x1="1" y1="30" x2="6" y2="30" stroke="#F5ECD7" strokeWidth="1"/>
          <line x1="1" y1="40" x2="8" y2="40" stroke="#F5ECD7" strokeWidth="1"/>
        </svg>
      </div>
      <div style={{ position:"fixed",top:"40%",right:"2%",animation:"float4 7s ease-in-out infinite 2s",opacity:0.1,pointerEvents:"none",filter:"blur(1px)" }}>
        <svg width="44" height="32" viewBox="0 0 44 32">
          <path d="M22 4 Q10 2 2 8 L2 28 Q10 22 22 24 Z" fill="#064E3B"/>
          <path d="M22 4 Q34 2 42 8 L42 28 Q34 22 22 24 Z" fill="#043D2E"/>
          <line x1="22" y1="4" x2="22" y2="24" stroke="#F5ECD7" strokeWidth="1.5"/>
        </svg>
      </div>
      {["6%,60%","92%,45%","50%,3%","88%,75%"].map((pos,i) => (
        <div key={i} style={{ position:"fixed",top:pos.split(",")[1],left:pos.split(",")[0],animation:`twinkle ${2+i*0.5}s ease-in-out infinite ${i*0.4}s`,fontSize:i%2===0?14:10,color:i%3===0?"#D97706":"#064E3B",opacity:0.3,pointerEvents:"none" }}>★</div>
      ))}

      {/* Green header */}
      <div style={{ background:"#064E3B", padding:"24px 20px 70px", position:"relative" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <p style={{ color:"rgba(255,255,255,0.8)", fontSize:16, fontWeight:700, margin:0 }}>የኔTutor</p>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            {pendingCount > 0 && (
              <div style={{ background:"#D97706", borderRadius:20, padding:"4px 12px", fontSize:12, color:"#fff", fontWeight:600 }}>
                {pendingCount} pending
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ padding:"0 20px", marginTop:-50 }}>

        {/* PROFILE TAB */}
        {activeTab === "profile" && (
          <div className="fade-up">
            <div style={{ background:"#fff", borderRadius:20, padding:20, marginBottom:16, boxShadow:"0 4px 20px rgba(0,0,0,0.08)" }}>

              {error && <div style={{ background:"#fef2f2", border:"1px solid #fecaca", borderRadius:10, padding:"10px 14px", marginBottom:14, color:"#dc2626", fontSize:13 }}>{error}</div>}

              {/* Avatar + name + rating */}
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
                <div style={{ display:"flex", alignItems:"center", gap:14 }}>
                  <div style={{ width:64, height:64, borderRadius:"50%", background:"#064E3B", display:"flex", alignItems:"center", justifyContent:"center", fontSize:26, fontWeight:700, color:"#fff", flexShrink:0 }}>
                    {user?.full_name?.charAt(0)}
                  </div>
                  <div>
                    <p style={{ fontWeight:700, fontSize:17, color:"#064E3B", margin:"0 0 2px" }}>{user?.full_name}</p>
                    <p style={{ fontSize:13, color:"#888", margin:0 }}>{user?.phone_number}</p>
                  </div>
                </div>
                <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:8 }}>
                  {avgRating && (
                    <div style={{ background:"#064E3B", borderRadius:20, padding:"6px 14px", display:"flex", alignItems:"center", gap:6 }}>
                      <span style={{ color:"#D97706", fontSize:14 }}>★</span>
                      <span style={{ color:"#fff", fontWeight:700, fontSize:15 }}>{avgRating}</span>
                    </div>
                  )}
                  <button onClick={startEditing} style={{ background:"#F5ECD7", color:"#064E3B", border:"1px solid #064E3B", borderRadius:10, padding:"6px 14px", fontSize:12, fontWeight:600, cursor:"pointer" }}>✏️ Edit Profile</button>
                </div>
              </div>

              {/* Stats */}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, padding:"14px 0", borderTop:"1px solid #f0f0f0", borderBottom:"1px solid #f0f0f0", marginBottom:16, textAlign:"center" }}>
                <div>
                  <p style={{ fontSize:20, fontWeight:700, color:"#064E3B", margin:0 }}>{profile?.total_jobs_completed ?? 0}</p>
                  <p style={{ fontSize:11, color:"#888", margin:"4px 0 0" }}>Sessions</p>
                </div>
                <div>
                  <p style={{ fontSize:20, fontWeight:700, color:"#064E3B", margin:0 }}>{profile?.rank_score ?? 0}</p>
                  <p style={{ fontSize:11, color:"#888", margin:"4px 0 0" }}>Rank</p>
                </div>
                <div>
                  <p style={{ fontSize:20, fontWeight:700, color:"#064E3B", margin:0 }}>{profile?.hourly_rate}</p>
                  <p style={{ fontSize:11, color:"#888", margin:"4px 0 0" }}>ETB/hr</p>
                </div>
              </div>

              {/* Bio */}
              <div style={{ marginBottom:14 }}>
                <p style={{ fontSize:13, fontWeight:600, color:"#064E3B", margin:"0 0 6px" }}>About</p>
                <p style={{ fontSize:13, color:"#555", margin:0, lineHeight:1.6 }}>{profile?.bio}</p>
              </div>

              {/* Tags */}
              <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                {profile?.subjects?.map(s => (
                  <span key={s} style={{ background:"#ECFDF5", color:"#064E3B", borderRadius:20, padding:"6px 14px", fontSize:12, fontWeight:500, border:"1px solid #d1fae5" }}>#{s}</span>
                ))}
                {profile?.grade_levels?.map(g => (
                  <span key={g} style={{ background:"#FEF9C3", color:"#854D0E", borderRadius:20, padding:"6px 14px", fontSize:12, fontWeight:500, border:"1px solid #fef08a" }}>#{g}</span>
                ))}
              </div>
            </div>

            {/* Edit modal */}
            {editing && (
              <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:200, display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
                <div style={{ background:"#fff", borderRadius:"20px 20px 0 0", padding:24, width:"100%", maxWidth:520, maxHeight:"85vh", overflowY:"auto" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
                    <p style={{ fontSize:17, fontWeight:700, color:"#064E3B", margin:0 }}>Edit Profile</p>
                    <button onClick={() => setEditing(false)} style={{ background:"none", border:"none", fontSize:20, cursor:"pointer", color:"#888" }}>✕</button>
                  </div>

                  {error && <div style={{ background:"#fef2f2", borderRadius:10, padding:"10px 14px", marginBottom:14, color:"#dc2626", fontSize:13 }}>{error}</div>}

                  <p style={{ fontSize:12, color:"#888", margin:"0 0 6px", textTransform:"uppercase", letterSpacing:0.5 }}>Full Name</p>
                  <input type="text" value={editName} onChange={e => setEditName(e.target.value)} style={{ width:"100%", border:"1px solid #e5e7eb", borderRadius:10, padding:"10px 14px", color:"#064E3B", fontSize:14, outline:"none", boxSizing:"border-box", marginBottom:14 }}/>

                  <p style={{ fontSize:12, color:"#888", margin:"0 0 6px", textTransform:"uppercase", letterSpacing:0.5 }}>Phone Number</p>
                  <input type="tel" value={editPhone} onChange={e => setEditPhone(e.target.value.replace(/[^0-9]/g,""))} maxLength={10} style={{ width:"100%", border:"1px solid #e5e7eb", borderRadius:10, padding:"10px 14px", color:"#064E3B", fontSize:14, outline:"none", boxSizing:"border-box", marginBottom:14 }}/>

                  <p style={{ fontSize:12, color:"#888", margin:"0 0 6px", textTransform:"uppercase", letterSpacing:0.5 }}>Hourly Rate (ETB)</p>
                  <input type="number" value={editRate} onChange={e => { if(e.target.value>=0) setEditRate(e.target.value); }} onKeyDown={e => { if(["-","e","+"].includes(e.key)) e.preventDefault(); }} min="0" style={{ width:"100%", border:"1px solid #e5e7eb", borderRadius:10, padding:"10px 14px", color:"#064E3B", fontSize:14, outline:"none", boxSizing:"border-box", marginBottom:14 }}/>

                  <p style={{ fontSize:12, color:"#888", margin:"0 0 6px", textTransform:"uppercase", letterSpacing:0.5 }}>Bio</p>
                  <textarea value={editBio} onChange={e => setEditBio(e.target.value)} rows={4} style={{ width:"100%", border:"1px solid #e5e7eb", borderRadius:10, padding:"10px 14px", color:"#064E3B", fontSize:14, outline:"none", resize:"none", boxSizing:"border-box", marginBottom:4 }}/>
                  <p style={{ fontSize:11, color:"#aaa", margin:"0 0 14px" }}>{editBio.length} characters (minimum 50)</p>

                  <p style={{ fontSize:12, color:"#888", margin:"0 0 8px", textTransform:"uppercase", letterSpacing:0.5 }}>Subjects</p>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:14 }}>
                    {SUBJECTS.map(s => (
                      <button key={s} onClick={() => toggleEditSubject(s)} style={{ padding:"8px 14px", borderRadius:20, border:`1.5px solid ${editSubjects.includes(s)?"#064E3B":"#e5e7eb"}`, background:editSubjects.includes(s)?"#064E3B":"#fff", color:editSubjects.includes(s)?"#fff":"#444", fontSize:13, cursor:"pointer" }}>{s}</button>
                    ))}
                  </div>

                  <p style={{ fontSize:12, color:"#888", margin:"0 0 8px", textTransform:"uppercase", letterSpacing:0.5 }}>Grade Levels</p>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:20 }}>
                    {GRADES.map(g => (
                      <button key={g} onClick={() => toggleEditGrade(g)} style={{ padding:"8px 14px", borderRadius:20, border:`1.5px solid ${editGrades.includes(g)?"#064E3B":"#e5e7eb"}`, background:editGrades.includes(g)?"#064E3B":"#fff", color:editGrades.includes(g)?"#fff":"#444", fontSize:13, cursor:"pointer" }}>{g}</button>
                    ))}
                  </div>

                  <button onClick={handleSaveAll} style={{ width:"100%", background:"#064E3B", color:"#fff", border:"none", borderRadius:14, padding:"15px", fontSize:16, fontWeight:700, cursor:"pointer" }}>Save All Changes</button>
                </div>
              </div>
            )}

            {/* Availability */}
            <div className="fade-up-2" style={{ background:"#fff", borderRadius:20, padding:20, marginBottom:16, boxShadow:"0 4px 20px rgba(0,0,0,0.08)" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
                <p style={{ fontSize:15, fontWeight:700, color:"#064E3B", margin:0 }}>Availability</p>
                {!editingAvailability && <button onClick={() => { setAvailability(profile?.availability || {}); setEditingAvailability(true); }} style={{ fontSize:12, color:"#888", background:"none", border:"none", cursor:"pointer" }}>✏️ Edit</button>}
              </div>
              {editingAvailability ? (
                <div>
                  {DAYS.map(day => (
                    <div key={day} style={{ marginBottom:10 }}>
                      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:4 }}>
                        <input type="checkbox" checked={!!availability[day]} onChange={() => toggleDay(day)} style={{ width:16, height:16, accentColor:"#064E3B" }}/>
                        <span style={{ color:"#064E3B", fontSize:14, fontWeight:500 }}>{day}</span>
                      </div>
                      {availability[day] && (
                        <div style={{ display:"flex", gap:12, marginLeft:26 }}>
                          <div>
                            <p style={{ fontSize:11, color:"#888", margin:"0 0 4px" }}>From</p>
                            <input type="time" value={availability[day].from} onChange={e => setAvailability(prev => ({ ...prev, [day]:{ ...prev[day], from:e.target.value } }))} style={{ border:"1px solid #e5e7eb", borderRadius:8, padding:"6px 10px", color:"#064E3B", fontSize:13 }}/>
                          </div>
                          <div>
                            <p style={{ fontSize:11, color:"#888", margin:"0 0 4px" }}>To</p>
                            <input type="time" value={availability[day].to} onChange={e => setAvailability(prev => ({ ...prev, [day]:{ ...prev[day], to:e.target.value } }))} style={{ border:"1px solid #e5e7eb", borderRadius:8, padding:"6px 10px", color:"#064E3B", fontSize:13 }}/>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  <div style={{ display:"flex", gap:8, marginTop:14 }}>
                    <button onClick={handleAvailabilityUpdate} style={{ flex:1, background:"#064E3B", color:"#fff", border:"none", borderRadius:10, padding:"10px", fontSize:13, fontWeight:600, cursor:"pointer" }}>Save</button>
                    <button onClick={() => setEditingAvailability(false)} style={{ flex:1, background:"none", border:"1px solid #e5e7eb", borderRadius:10, padding:"10px", fontSize:13, cursor:"pointer", color:"#666" }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div>
                  {profile?.availability && Object.keys(profile.availability).filter(d => profile.availability[d]).length > 0 ? (
                    Object.entries(profile.availability).filter(([_,v]) => v).map(([day, times]) => (
                      <div key={day} style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:"1px solid #f5f5f5" }}>
                        <p style={{ color:"#064E3B", fontSize:13, fontWeight:500, margin:0 }}>{day}</p>
                        <p style={{ color:"#888", fontSize:13, margin:0 }}>{times.from} — {times.to}</p>
                      </div>
                    ))
                  ) : (
                    <p style={{ color:"#aaa", fontSize:13, textAlign:"center", padding:"16px 0" }}>No availability set yet</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* BOOKINGS TAB */}
        {activeTab === "bookings" && (
          <div className="fade-up">
            <div style={{ background:"#fff", borderRadius:20, padding:20, boxShadow:"0 4px 20px rgba(0,0,0,0.08)" }}>
              <p style={{ fontSize:15, fontWeight:700, color:"#064E3B", margin:"0 0 14px" }}>Bookings</p>
              {bookings.length === 0 ? (
                <p style={{ color:"#aaa", fontSize:13, textAlign:"center", padding:"20px 0" }}>No bookings yet — students will find you soon!</p>
              ) : (
                bookings.map(booking => (
                  <div key={booking.id} style={{ border:"1px solid #f0f0f0", borderRadius:14, padding:14, marginBottom:12 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
                      <div>
                        <p style={{ fontWeight:600, fontSize:14, color:"#064E3B", margin:"0 0 4px" }}>{booking.students?.users?.full_name}</p>
                        <p style={{ fontSize:12, color:"#888", margin:"0 0 2px" }}>{booking.subject}</p>
                        <p style={{ fontSize:12, color:"#888", margin:"0 0 2px" }}>{booking.session_type === "face_to_face" ? "Face to Face" : "Online"}</p>
                        <p style={{ fontSize:12, color:"#888", margin:0 }}>{new Date(booking.date_time).toLocaleString()}</p>
                      </div>
                      <span style={{ fontSize:11, padding:"4px 10px", borderRadius:20, fontWeight:500, background:booking.status==="pending"?"#FEF9C3":booking.status==="confirmed"?"#ECFDF5":booking.status==="completed"?"#DCFCE7":"#FEE2E2", color:booking.status==="pending"?"#854D0E":booking.status==="confirmed"?"#064E3B":booking.status==="completed"?"#166534":"#991B1B" }}>
                        {booking.status}
                      </span>
                    </div>
                    {booking.status === "pending" && (
                      <div>
                        <button onClick={() => handleBookingAction(booking.id, "confirmed")} style={{ width:"100%", background:"#064E3B", color:"#fff", border:"none", borderRadius:10, padding:"10px", fontSize:13, fontWeight:600, cursor:"pointer", marginBottom:8 }}>✅ Accept Booking</button>
                        {declineId === booking.id ? (
                          <div>
                            <textarea value={declineReason} onChange={e => setDeclineReason(e.target.value)} placeholder="Reason for declining..." rows={2} style={{ width:"100%", border:"1px solid #e5e7eb", borderRadius:10, padding:"10px", color:"#064E3B", fontSize:13, outline:"none", resize:"none", boxSizing:"border-box", marginBottom:8 }}/>
                            <div style={{ display:"flex", gap:6 }}>
                              <button onClick={() => handleDecline(booking.id)} style={{ flex:1, background:"#dc2626", color:"#fff", border:"none", borderRadius:10, padding:"8px", fontSize:13, cursor:"pointer" }}>Confirm Decline</button>
                              <button onClick={() => { setDeclineId(null); setDeclineReason(""); }} style={{ flex:1, background:"none", border:"1px solid #e5e7eb", borderRadius:10, padding:"8px", fontSize:13, cursor:"pointer", color:"#666" }}>Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <button onClick={() => setDeclineId(booking.id)} style={{ width:"100%", background:"transparent", color:"#dc2626", border:"1px solid #fecaca", borderRadius:10, padding:"8px", fontSize:13, cursor:"pointer" }}>✕ Decline Booking</button>
                        )}
                      </div>
                    )}
                    {booking.status === "confirmed" && (
                      <button onClick={() => handleBookingAction(booking.id, "completed")} style={{ width:"100%", background:"#16a34a", color:"#fff", border:"none", borderRadius:10, padding:"10px", fontSize:13, fontWeight:600, cursor:"pointer" }}>🎉 Mark as Completed</button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* REVIEWS TAB */}
        {activeTab === "reviews" && (
          <div className="fade-up">
            <div style={{ background:"#fff", borderRadius:20, padding:20, boxShadow:"0 4px 20px rgba(0,0,0,0.08)" }}>
              <p style={{ fontSize:15, fontWeight:700, color:"#064E3B", margin:"0 0 14px" }}>Student Reviews ({ratings.length})</p>
              {ratings.length === 0 ? (
                <p style={{ color:"#aaa", fontSize:13, textAlign:"center", padding:"20px 0" }}>No reviews yet</p>
              ) : (
                ratings.map((r, i) => (
                  <div key={i} style={{ borderBottom: i < ratings.length-1 ? "1px solid #f5f5f5" : "none", paddingBottom:12, marginBottom:12 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
                      <p style={{ fontSize:13, fontWeight:500, color:"#064E3B", margin:0 }}>{r.students?.users?.full_name ?? "Student"}</p>
                      <span style={{ color:"#D97706", fontSize:13 }}>{"★".repeat(r.score)}{"☆".repeat(5-r.score)}</span>
                    </div>
                    {r.feedback_text && <p style={{ fontSize:13, color:"#666", margin:0 }}>"{r.feedback_text}"</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </div>

      {/* Bottom nav */}
      <div style={{ position:"fixed", bottom:0, left:0, right:0, background:"#fff", borderTop:"1px solid #f0f0f0", padding:"10px 0 14px", display:"flex", justifyContent:"space-around", boxShadow:"0 -4px 16px rgba(0,0,0,0.06)", zIndex:100 }}>
        {[
          { id:"profile", icon:"👤", label:"Profile" },
          { id:"bookings", icon:"📅", label:"Bookings" },
          { id:"reviews", icon:"⭐", label:"Reviews" },
        ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4, background:"none", border:"none", cursor:"pointer", position:"relative" }}>
            <span style={{ fontSize:22 }}>{tab.icon}</span>
            {tab.id === "bookings" && pendingCount > 0 && (
              <div style={{ position:"absolute", top:-2, right:-4, width:16, height:16, background:"#D97706", borderRadius:"50%", fontSize:10, color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700 }}>{pendingCount}</div>
            )}
            <span style={{ fontSize:11, color: activeTab===tab.id ? "#064E3B" : "#aaa", fontWeight: activeTab===tab.id ? 700 : 400 }}>{tab.label}</span>
            {activeTab === tab.id && <div style={{ position:"absolute", bottom:-14, width:24, height:3, background:"#064E3B", borderRadius:2 }}/>}
          </button>
        ))}
      </div>

    </main>
  );
}