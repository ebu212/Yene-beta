"use client";
import { useState, useEffect, useMemo } from "react";
import { supabase } from "../supabaseClient";
import ChatWindow from "../ChatWindow";
import NotificationBell from "../NotificationBell";

const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const SUBJECTS = ["Math","English","Physics","Chemistry","Biology","History","Geography"];
const GRADES = ["Grade 1","Grade 2","Grade 3","Grade 4","Grade 5","Grade 6","Grade 7","Grade 8","Grade 9","Grade 10","Grade 11","Grade 12"];

function SessionTimer({ booking, onComplete, onStart }) {
  const [seconds, setSeconds] = useState(() =>
    booking.session_start_time ? Math.floor((Date.now() - new Date(booking.session_start_time).getTime()) / 1000) : 0
  );

  useEffect(() => {
    if (!booking.session_start_time) return;
    const interval = setInterval(() => {
      setSeconds(Math.floor((Date.now() - new Date(booking.session_start_time).getTime()) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [booking.session_start_time]);

  const format = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h > 0 ? h + "h " : ""}${m}m ${sec}s`;
  };

  if (!booking.session_start_time) {
    return (
      <button onClick={() => onStart(booking.id)}
        style={{ width:"100%",background:"#064E3B",color:"#fff",border:"none",borderRadius:10,padding:"10px",fontSize:13,fontWeight:600,cursor:"pointer",marginBottom:8 }}>
        ▶ Start Session
      </button>
    );
  }

  return (
    <div style={{ background:"#ECFDF5",borderRadius:10,padding:"12px 14px",marginBottom:8 }}>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10 }}>
        <div style={{ display:"flex",alignItems:"center",gap:8 }}>
          <div style={{ width:8,height:8,borderRadius:"50%",background:"#16a34a",animation:"pulse 1s ease-in-out infinite" }}/>
          <p style={{ fontSize:13,fontWeight:600,color:"#064E3B",margin:0 }}>
            {booking.session_accepted ? "Session in progress" : "Waiting for student to accept…"}
          </p>
        </div>
        <p style={{ fontSize:16,fontWeight:700,color:"#064E3B",margin:0,fontFamily:"monospace" }}>{format(seconds)}</p>
      </div>
      <button onClick={onComplete}
        style={{ width:"100%",background:"#16a34a",color:"#fff",border:"none",borderRadius:10,padding:"10px",fontSize:13,fontWeight:600,cursor:"pointer" }}>
        🎉 Complete Session
      </button>
    </div>
  );
}

// ─── Apply / Bid Modal ───────────────────────────────────────────────────────
function ApplyModal({ job, tutorId, tutorRate, onClose, onApplied }) {
  const [message, setMessage] = useState("");
  const [bidAmount, setBidAmount] = useState(tutorRate ? tutorRate * (job.days_per_week * 4) : "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Estimated monthly for tutor at default rate
  const sessionsPerMonth = (job.days_per_week || 2) * 4;
  const budgetMid = job.budget_min && job.budget_max ? Math.round((job.budget_min + job.budget_max) / 2) : null;

  const handleApply = async () => {
    if (message.trim().length < 10) { setError("Please write at least a short message (10 chars)."); return; }
    if (!bidAmount || isNaN(bidAmount) || bidAmount <= 0) { setError("Please enter your monthly rate bid."); return; }
    setLoading(true);
    const { error: err } = await supabase.from("job_applications").insert([{
      job_id: job.id,
      tutor_id: tutorId,
      message: message.trim(),
      bid_amount: parseInt(bidAmount),
      status: "pending",
    }]);
    if (err) { setError(err.message); setLoading(false); return; }

    const studentUserId = job.students?.user_id;
    if (studentUserId) {
      await supabase.from("notifications").insert([{
        user_id: studentUserId,
        type: "new_bid",
        title: "New tutor bid",
        body: `You received a new bid for your ${job.subject} request`,
        link_job_id: job.id,
      }]);
    }

    setLoading(false);
    onApplied();
  };

  return (
    <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",zIndex:300,display:"flex",alignItems:"flex-end",justifyContent:"center" }}>
      <div style={{ background:"#fff",borderRadius:"20px 20px 0 0",padding:"24px 20px 36px",width:"100%",maxWidth:520,maxHeight:"90vh",overflowY:"auto" }}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16 }}>
          <p style={{ fontSize:17,fontWeight:700,color:"#064E3B",margin:0 }}>Apply & Place Your Bid</p>
          <button onClick={onClose} style={{ background:"none",border:"none",fontSize:22,cursor:"pointer",color:"#888" }}>✕</button>
        </div>

        {/* Job summary */}
        <div style={{ background:"#F0FDF4",borderRadius:12,padding:"12px 14px",marginBottom:16 }}>
          <p style={{ fontSize:14,fontWeight:700,color:"#064E3B",margin:"0 0 4px" }}>
            {job.students?.users?.full_name ? `${job.students.users.full_name} — ` : ""}{job.subject} · {job.grade_level}
          </p>
          <p style={{ fontSize:13,color:"#555",margin:"0 0 2px" }}>{job.days_per_week}x/week · {sessionsPerMonth} sessions/month</p>
          <p style={{ fontSize:13,color:"#555",margin:"0 0 2px" }}>Budget: {job.budget_min?.toLocaleString()}–{job.budget_max?.toLocaleString()} ETB/mo</p>
          {job.sub_city && <p style={{ fontSize:12,color:"#888",margin:0 }}>📍 {job.sub_city} (Zone {job.zone})</p>}
          {job.notes && <p style={{ fontSize:12,color:"#555",fontStyle:"italic",margin:"6px 0 0" }}>{job.notes}</p>}
        </div>

        {error && <div style={{ background:"#fef2f2",borderRadius:10,padding:"10px 14px",marginBottom:12,color:"#dc2626",fontSize:13 }}>{error}</div>}

        {/* Bid amount */}
        <p style={{ fontSize:12,color:"#888",margin:"0 0 8px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Your Monthly Rate (ETB)</p>
        <div style={{ border:"1.5px solid #e5e7eb",borderRadius:10,padding:"12px 16px",marginBottom:8,display:"flex",alignItems:"center",gap:10 }}>
          <span style={{ fontSize:18 }}>💰</span>
          <input type="number" value={bidAmount} onChange={e=>setBidAmount(e.target.value)} onKeyDown={e=>["-","e","+"].includes(e.key)&&e.preventDefault()} placeholder="e.g. 3000" min="0"
            style={{ border:"none",outline:"none",fontSize:18,fontWeight:700,color:"#064E3B",width:"100%",background:"transparent" }}/>
          <span style={{ fontSize:13,color:"#888",whiteSpace:"nowrap" }}>ETB/mo</span>
        </div>

        {budgetMid && (
          <div style={{ display:"flex",gap:8,marginBottom:14,flexWrap:"wrap" }}>
            {[job.budget_min, budgetMid, job.budget_max].filter(Boolean).map((v,i)=>(
              <button key={i} onClick={()=>setBidAmount(v)}
                style={{ flex:1,padding:"7px",borderRadius:8,border:`1.5px solid ${parseInt(bidAmount)===v?"#064E3B":"#e5e7eb"}`,background:parseInt(bidAmount)===v?"#064E3B":"#fafafa",color:parseInt(bidAmount)===v?"#fff":"#444",fontSize:12,fontWeight:600,cursor:"pointer",textAlign:"center" }}>
                {v.toLocaleString()}
                <div style={{ fontSize:10,opacity:0.7,fontWeight:400 }}>{i===0?"Min":i===1?"Mid":"Max"}</div>
              </button>
            ))}
          </div>
        )}

        <p style={{ fontSize:12,color:"#888",margin:"0 0 8px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Your message to the student</p>
        <textarea value={message} onChange={e=>setMessage(e.target.value)} placeholder="Introduce yourself and explain why you're a great fit for this student..." rows={4}
          style={{ width:"100%",border:"1px solid #e5e7eb",borderRadius:10,padding:"12px 14px",fontSize:14,color:"#111",outline:"none",resize:"none",boxSizing:"border-box",lineHeight:1.6,marginBottom:16 }}/>

        <button onClick={handleApply} disabled={loading}
          style={{ width:"100%",background:"#064E3B",color:"#fff",border:"none",borderRadius:14,padding:"15px",fontSize:16,fontWeight:700,cursor:"pointer",opacity:loading?0.7:1 }}>
          {loading?"Sending…":`Send Bid — ${bidAmount ? parseInt(bidAmount).toLocaleString() : "?"} ETB/mo`}
        </button>
      </div>
    </div>
  );
}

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
  const [fetchError, setFetchError] = useState("");
  const [actionError, setActionError] = useState("");
  const [platformStats, setPlatformStats] = useState({ activeTutors:null, studentsThisMonth:null });
  const [demandSubjects, setDemandSubjects] = useState([]);

  const [jobPosts, setJobPosts] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [myApplications, setMyApplications] = useState([]);
  const [applyingJob, setApplyingJob] = useState(null);
  const [appliedToast, setAppliedToast] = useState(false);
  const [chatBooking, setChatBooking] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});

  useEffect(() => {
    const confirmedBookings = bookings.filter(b => b.status === "confirmed");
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
      .channel(`unread-tutor-${localStorage.getItem("user_id")}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => {
        checkUnread();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "bookings" }, (payload) => {
        setBookings(prev => prev.map(b => b.id === payload.new.id ? { ...b, session_start_time: payload.new.session_start_time, session_accepted: payload.new.session_accepted } : b));
      })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [bookings, chatBooking]);
  useEffect(() => {
    const fetchDashboard = async () => {
      setLoading(true);
      setFetchError("");
      try {
        const userId = localStorage.getItem("user_id");
        if (!userId) { setFetchError("You're not logged in. Please log in again."); setLoading(false); return; }

        const { data: userData, error: userErr } = await supabase.from("users").select("*").eq("id", userId).single();
        if (userErr) throw userErr;
        setUser(userData);

        const { data: profileData } = await supabase.from("tutor_profiles").select("*").eq("user_id", userId).single();
        setProfile(profileData || null);

        if (profileData?.id) {
          const { data: bookingsData, error: bookingsErr } = await supabase
            .from("bookings")
            .select("*, students(*, users(full_name))")
            .eq("tutor_id", profileData.id)
            .order("created_at", { ascending: false }); // newest first
          if (bookingsErr) throw bookingsErr;
          setBookings(bookingsData || []);

          const { data: ratingsData, error: ratingsErr } = await supabase
            .from("ratings")
            .select("score, feedback_text, created_at, students(users(full_name))")
            .eq("tutor_id", profileData.id)
            .order("created_at", { ascending: false });
          if (ratingsErr) throw ratingsErr;
          setRatings(ratingsData || []);

          const { data: appsData } = await supabase.from("job_applications").select("job_id").eq("tutor_id", profileData.id);
          setMyApplications((appsData || []).map(a => a.job_id));
        }

        try {
          const { count: activeTutors } = await supabase.from("tutor_profiles").select("id", { count:"exact", head:true });
          const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0,0,0,0);
          const { count: studentsThisMonth } = await supabase.from("bookings").select("id", { count:"exact", head:true }).eq("status","completed").gte("date_time", startOfMonth.toISOString());
          setPlatformStats({ activeTutors: activeTutors??0, studentsThisMonth: studentsThisMonth??0 });

          const { data: openSubjects } = await supabase.from("bookings").select("subject").eq("status","pending");
          if (openSubjects) {
            const counts = {};
            openSubjects.forEach(b => { const s=(b.subject||"").trim(); if(!s||s.startsWith("DECLINED:")) return; counts[s]=(counts[s]||0)+1; });
            const mySubjects = profileData?.subjects || [];
            setDemandSubjects(Object.entries(counts).filter(([s])=>!mySubjects.includes(s)).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([subject,count])=>({subject,count})));
          }
        } catch(e) { console.error("Platform widgets:", e); }
      } catch (err) {
        console.error(err);
        setFetchError("We couldn't load your dashboard. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  useEffect(() => {
    if (activeTab !== "jobs") return;
    const fetchJobs = async () => {
      setJobsLoading(true);
      // Try with student name join; fall back gracefully if FK hint doesn't match
      let { data, error: jobsErr } = await supabase
        .from("job_posts")
        .select("*, students!job_posts_student_id_fkey(user_id, users(full_name))")
        .eq("status", "open")
        .order("created_at", { ascending: false });
      if (jobsErr) {
        console.warn("Jobs join failed, retrying plain:", jobsErr.message);
        const fallback = await supabase
          .from("job_posts")
          .select("*")
          .eq("status", "open")
          .order("created_at", { ascending: false });
        if (fallback.error) console.error("Jobs fetch error:", fallback.error.message);
        data = fallback.data;
      }
      setJobPosts(data || []);
      setJobsLoading(false);
    };
    fetchJobs();
  }, [activeTab]);

  const avgRating = ratings.length ? (ratings.reduce((s,r)=>s+r.score,0)/ratings.length).toFixed(1) : null;

  // Sort: pending first (newest pending first), then confirmed (active, newest first), then rest
  const sortedBookings = useMemo(() => {
    const pending = bookings.filter(b => b.status === "pending");
    const confirmed = bookings.filter(b => b.status === "confirmed");
    const rest = bookings.filter(b => b.status !== "pending" && b.status !== "confirmed");
    // Each group is already sorted newest first from the DB query
    return [...pending, ...confirmed, ...rest];
  }, [bookings]);

  const pendingCount = bookings.filter(b => b.status === "pending").length;

  const { sessionsThisMonth, earningsThisMonth } = useMemo(() => {
    const now = new Date();
    const completedThisMonth = bookings.filter(b => {
      if (b.status !== "completed") return false;
      const d = new Date(b.date_time);
      return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear();
    });
    return { sessionsThisMonth: completedThisMonth.length, earningsThisMonth: completedThisMonth.length*(profile?.hourly_rate||0) };
  }, [bookings, profile]);

  const recentActivity = useMemo(() => {
    const fromBookings = bookings.filter(b=>b.status!=="pending").map(b => ({
      date: b.created_at||b.date_time,
      icon: b.status==="completed"?"🎉":b.status==="confirmed"?"✅":"✕",
      text: b.status==="completed"?`Session with ${b.students?.users?.full_name||"a student"} marked completed`:b.status==="confirmed"?`Confirmed a booking with ${b.students?.users?.full_name||"a student"}`:`Booking with ${b.students?.users?.full_name||"a student"} was declined`,
    }));
    const fromRatings = ratings.map(r=>({ date:r.created_at,icon:"⭐",text:`${r.students?.users?.full_name||"A student"} left a ${r.score}★ review` }));
    return [...fromBookings,...fromRatings].filter(a=>a.date).sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,5);
  }, [bookings, ratings]);

  const startEditing = () => {
    setEditName(user?.full_name||""); setEditPhone(user?.phone_number||""); setEditBio(profile?.bio||"");
    setEditRate(profile?.hourly_rate||""); setEditSubjects(profile?.subjects||[]); setEditGrades(profile?.grade_levels||[]);
    setEditing(true); setError("");
  };

  const handleSaveAll = async () => {
    const nameParts = editName.trim().split(" ").filter(Boolean);
    if (nameParts.length < 2) { setError("Please enter full name including father's name."); return; }
    const nameRegex = /^[a-zA-ZÀ-ÿ\u1200-\u137F\s]+$/;
    if (!nameRegex.test(editName.trim())) { setError("Name must contain letters only."); return; }
    if (editPhone.length !== 10) { setError("Phone must be exactly 10 digits."); return; }
    if (editBio.trim().length < 50) { setError("Bio must be at least 50 characters."); return; }
    if (!editRate || editRate <= 0) { setError("Please enter a valid hourly rate."); return; }
    try {
      const userId = localStorage.getItem("user_id");
      const { error: userErr } = await supabase.from("users").update({ full_name:editName.trim(), phone_number:editPhone }).eq("id", userId);
      if (userErr) throw userErr;
      const { error: profileErr } = await supabase.from("tutor_profiles").upsert({ user_id:userId, bio:editBio.trim(), hourly_rate:parseFloat(editRate), subjects:editSubjects, grade_levels:editGrades }, { onConflict:"user_id" });
      if (profileErr) throw profileErr;
      setUser({...user,full_name:editName.trim(),phone_number:editPhone});
      setProfile({...profile,bio:editBio.trim(),hourly_rate:parseFloat(editRate),subjects:editSubjects,grade_levels:editGrades});
      setEditing(false); setError("");
    } catch(err) { console.error(err); setError("Something went wrong. Please try again."); }
  };

  const toggleEditSubject = (s) => setEditSubjects(prev=>prev.includes(s)?prev.filter(x=>x!==s):[...prev,s]);
  const toggleEditGrade = (g) => setEditGrades(prev=>prev.includes(g)?prev.filter(x=>x!==g):[...prev,g]);

  const handleBookingAction = async (bookingId, newStatus) => {
    setActionError("");
    try {
      const { error: err } = await supabase.from("bookings").update({ status:newStatus }).eq("id", bookingId);
      if (err) throw err;
      if (newStatus === "confirmed") {
        const b = bookings.find(x => x.id === bookingId);
        const studentUserId = b?.students?.user_id;
        if (studentUserId) {
          await supabase.from("notifications").insert([{
            user_id: studentUserId,
            type: "booking_confirmed",
            title: "Booking confirmed!",
            body: `${user?.full_name || "Your tutor"} accepted your booking request`,
            link_booking_id: bookingId,
          }]);
        }
      }
      if (newStatus === "completed") {
        await supabase.from("bookings").update({ session_start_time: null, session_accepted: false }).eq("id", bookingId);
        const wasFirstSession = (profile?.total_jobs_completed??0) === 0;
        const newJobs=(profile?.total_jobs_completed??0)+1;
        const newRank=(profile?.rank_score??0)+10;
        const { error: pErr } = await supabase.from("tutor_profiles").update({ total_jobs_completed:newJobs, rank_score:newRank }).eq("id", profile?.id);
        if (pErr) throw pErr;
        setProfile({...profile,total_jobs_completed:newJobs,rank_score:newRank});

        if (wasFirstSession && profile?.referred_by) {
          const { data: referrer } = await supabase.from("tutor_profiles").select("id, rank_score, user_id").eq("referral_code", profile.referred_by).maybeSingle();
          if (referrer) {
            await supabase.from("tutor_profiles").update({ rank_score: (referrer.rank_score??0)+25 }).eq("id", referrer.id);
            await supabase.from("notifications").insert([{
              user_id: referrer.user_id,
              type: "referral_bonus",
              title: "Referral bonus! 🎁",
              body: "A tutor you referred completed their first session — +25 rank points.",
            }]);
          }
        }
      }
      setBookings(bookings.map(b=>b.id===bookingId?{...b,status:newStatus,session_start_time:null,session_accepted:false}:b));
    } catch(err) { console.error(err); setActionError("Couldn't update that booking. Please try again."); }
  };

  const handleDecline = async (bookingId) => {
    if (!declineReason.trim()) { alert("Please enter a reason."); return; }
    setActionError("");
    try {
      const { error: err } = await supabase.from("bookings").update({ status:"cancelled", decline_reason:declineReason.trim() }).eq("id", bookingId);
      if (err) throw err;
      const b = bookings.find(x => x.id === bookingId);
      const studentUserId = b?.students?.user_id;
      if (studentUserId) {
        await supabase.from("notifications").insert([{
          user_id: studentUserId,
          type: "booking_declined",
          title: "Booking declined",
          body: declineReason.trim(),
          link_booking_id: bookingId,
        }]);
      }
      setBookings(bookings.map(b=>b.id===bookingId?{...b,status:"cancelled",decline_reason:declineReason.trim()}:b));
      setDeclineId(null); setDeclineReason("");
    } catch(err) { console.error(err); setActionError("Couldn't decline that booking. Please try again."); }
  };

  const handleStartSession = async (bookingId) => {
    const now = new Date().toISOString();
    const { error: err } = await supabase.from("bookings").update({ session_start_time: now, session_accepted: false }).eq("id", bookingId);
    if (err) { setActionError("Couldn't start the session."); return; }
    setBookings(bookings.map(b => b.id === bookingId ? { ...b, session_start_time: now, session_accepted: false } : b));
  };

  const handleMarkPaid = async (bookingId) => {
    setActionError("");
    try {
      const { error: err } = await supabase.from("bookings")
        .update({ payment_status: "paid", last_payment_date: new Date().toISOString() })
        .eq("id", bookingId);
      if (err) throw err;
      setBookings(bookings.map(b => b.id === bookingId ? { ...b, payment_status: "paid", last_payment_date: new Date().toISOString() } : b));
    } catch(err) { console.error(err); setActionError("Couldn't update payment status."); }
  };

  const handleAvailabilityUpdate = async () => {
    setActionError("");
    try {
      const { error: err } = await supabase.from("tutor_profiles").update({ availability }).eq("user_id", localStorage.getItem("user_id"));
      if (err) throw err;
      setProfile({...profile,availability}); setEditingAvailability(false);
    } catch(err) { console.error(err); setActionError("Couldn't save your availability. Please try again."); }
  };

  const toggleDay = (day) => setAvailability(prev=>({...prev,[day]:prev[day]?undefined:{from:"08:00",to:"17:00"}}));

  const handleGenerateReferralCode = async () => {
    const userId = localStorage.getItem("user_id");
    const code = "TUT" + userId.slice(0, 6).toUpperCase();
    const { error: err } = await supabase.from("tutor_profiles").update({ referral_code: code }).eq("id", profile?.id);
    if (err) { setActionError("Couldn't generate your code. Please try again."); return; }
    setProfile({ ...profile, referral_code: code });
  };

  const handleRequestVerification = async () => {
    try {
      const { error: err } = await supabase.from("tutor_profiles").update({ verification_requested: true }).eq("id", profile?.id);
      if (err) throw err;
      setProfile({ ...profile, verification_requested: true });
    } catch(err) { console.error(err); setActionError("Couldn't submit verification request."); }
  };

  const handleApplied = () => {
    setMyApplications(prev=>[...prev, applyingJob.id]);
    setApplyingJob(null);
    setAppliedToast(true);
    setTimeout(()=>setAppliedToast(false),3000);
  };

  if (loading) return (
    <main style={{ minHeight:"100vh",background:"#F5ECD7",display:"flex",alignItems:"center",justifyContent:"center" }}>
      <p style={{ color:"#064E3B" }}>Loading...</p>
    </main>
  );

  if (fetchError) return (
    <main style={{ minHeight:"100vh",background:"#F5ECD7",display:"flex",alignItems:"center",justifyContent:"center",padding:20 }}>
      <p style={{ color:"#dc2626",textAlign:"center" }}>{fetchError}</p>
    </main>
  );

  return (
    <main style={{ minHeight:"100vh",background:"#F5ECD7",paddingBottom:80,position:"relative",overflow:"hidden" }}>
      <style>{`
        @keyframes float1{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-18px) rotate(5deg)}}
        @keyframes twinkle{0%,100%{opacity:0.15}50%{opacity:0.5}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.2);opacity:0.75}}
        @keyframes slideDown{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}
        .fade-up{animation:fadeUp 0.5s ease forwards;}
        .fade-up-2{animation:fadeUp 0.5s ease 0.1s forwards;opacity:0;}
        .fade-up-3{animation:fadeUp 0.5s ease 0.2s forwards;opacity:0;}
      `}</style>

      {appliedToast && (
        <div style={{ position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:"#064E3B",color:"#fff",borderRadius:30,padding:"12px 24px",fontSize:14,fontWeight:600,zIndex:400,animation:"slideDown 0.3s ease",whiteSpace:"nowrap" }}>
          ✅ Application sent! The student will see it soon.
        </div>
      )}

      {applyingJob && <ApplyModal job={applyingJob} tutorId={profile?.id} tutorRate={profile?.hourly_rate} onClose={()=>setApplyingJob(null)} onApplied={handleApplied}/>}

      {/* Floating bg */}
      <div style={{ position:"fixed",top:"5%",left:"3%",animation:"float1 5s ease-in-out infinite",opacity:0.12,pointerEvents:"none",filter:"blur(1px)" }}>
        <svg width="36" height="44" viewBox="0 0 36 44" fill="none"><rect x="4" y="2" width="28" height="40" rx="4" fill="#064E3B"/><rect x="4" y="2" width="6" height="40" rx="2" fill="#043D2E"/><line x1="12" y1="12" x2="28" y2="12" stroke="#F5ECD7" strokeWidth="1.5"/><line x1="12" y1="18" x2="28" y2="18" stroke="#F5ECD7" strokeWidth="1.5"/><line x1="12" y1="24" x2="22" y2="24" stroke="#F5ECD7" strokeWidth="1.5"/></svg>
      </div>
      {["6%,60%","92%,45%","50%,3%","88%,75%"].map((pos,i)=>(
        <div key={i} style={{ position:"fixed",top:pos.split(",")[1],left:pos.split(",")[0],animation:`twinkle ${2+i*0.5}s ease-in-out infinite ${i*0.4}s`,fontSize:i%2===0?14:10,color:i%3===0?"#D97706":"#064E3B",opacity:0.3,pointerEvents:"none" }}>★</div>
      ))}

      {/* Header */}
      <div style={{ background:"#064E3B",padding:"24px 20px 70px",position:"relative" }}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center" }}>
          <p style={{ color:"rgba(255,255,255,0.8)",fontSize:16,fontWeight:700,margin:0 }}>የኔTutor</p>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            {pendingCount > 0 && (
              <div style={{ background:"#D97706",borderRadius:20,padding:"4px 12px",fontSize:12,color:"#fff",fontWeight:600,display:"flex",alignItems:"center",gap:6 }}>
                <div style={{ width:7,height:7,borderRadius:"50%",background:"#fff",animation:"pulse 1.2s ease-in-out infinite" }}/>
                {pendingCount} pending
              </div>
            )}
            <NotificationBell userId={user?.id} onNavigate={(n) => {
              if (n.type === "new_message" && n.link_booking_id) {
                const b = bookings.find(x => x.id === n.link_booking_id);
                if (b) { setActiveTab("bookings"); setChatBooking(b); return; }
              }
              if (n.link_booking_id) setActiveTab("bookings");
              else if (n.link_job_id) setActiveTab("jobs");
            }}/>
          </div>
        </div>
      </div>

      <div style={{ padding:"0 20px",marginTop:-50 }}>
        {actionError && (
          <div style={{ background:"#fef2f2",border:"1px solid #fecaca",borderRadius:10,padding:"10px 14px",marginBottom:16,color:"#dc2626",fontSize:13 }}>{actionError}</div>
        )}

        {/* ── PROFILE TAB ───────────────────────────────────────────────── */}
        {activeTab === "profile" && (
          <div className="fade-up">
            <p style={{ color:"rgba(6,78,59,0.7)",fontSize:13,margin:"0 0 14px" }}>Manage your profile, see what's happening with your bookings, and track your earnings.</p>

            <div style={{ background:"#fff",borderRadius:20,padding:20,marginBottom:16,boxShadow:"0 4px 20px rgba(0,0,0,0.08)" }}>
              {error && <div style={{ background:"#fef2f2",border:"1px solid #fecaca",borderRadius:10,padding:"10px 14px",marginBottom:14,color:"#dc2626",fontSize:13 }}>{error}</div>}
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16 }}>
                <div style={{ display:"flex",alignItems:"center",gap:14 }}>
                  <div style={{ width:64,height:64,borderRadius:"50%",background:"#064E3B",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,fontWeight:700,color:"#fff",flexShrink:0 }}>
                    {user?.full_name?.charAt(0)}
                  </div>
                  <div>
                    <p style={{ fontWeight:700,fontSize:17,color:"#064E3B",margin:"0 0 2px" }}>{user?.full_name}</p>
                    <p style={{ fontSize:13,color:"#888",margin:0 }}>{user?.phone_number}</p>
                    {profile?.sub_city && <p style={{ fontSize:12,color:"#888",margin:"3px 0 0" }}>📍 {profile.sub_city} · Zone {profile.zone}</p>}
                  </div>
                </div>
                <div style={{ display:"flex",flexDirection:"column",alignItems:"flex-end",gap:8 }}>
                  {avgRating && (
                    <div style={{ background:"#064E3B",borderRadius:20,padding:"6px 14px",display:"flex",alignItems:"center",gap:6 }}>
                      <span style={{ color:"#D97706",fontSize:14 }}>★</span>
                      <span style={{ color:"#fff",fontWeight:700,fontSize:15 }}>{avgRating}</span>
                    </div>
                  )}
                  {profile?.verified && (
                    <div style={{ background:"#DBEAFE",borderRadius:20,padding:"5px 12px",display:"flex",alignItems:"center",gap:5 }}>
                      <span style={{ fontSize:12 }}>🛡️</span>
                      <span style={{ color:"#1D4ED8",fontWeight:700,fontSize:11 }}>Verified</span>
                    </div>
                  )}
                  <button onClick={startEditing} style={{ background:"#F5ECD7",color:"#064E3B",border:"1px solid #064E3B",borderRadius:10,padding:"6px 14px",fontSize:12,fontWeight:600,cursor:"pointer" }}>✏️ Edit Profile</button>
                </div>
              </div>

              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,padding:"14px 0",borderTop:"1px solid #f0f0f0",borderBottom:"1px solid #f0f0f0",marginBottom:16,textAlign:"center" }}>
                <div><p style={{ fontSize:20,fontWeight:700,color:"#064E3B",margin:0 }}>{profile?.total_jobs_completed??0}</p><p style={{ fontSize:11,color:"#888",margin:"4px 0 0" }}>Sessions</p></div>
                <div><p style={{ fontSize:20,fontWeight:700,color:"#064E3B",margin:0 }}>{profile?.rank_score??0}</p><p style={{ fontSize:11,color:"#888",margin:"4px 0 0" }}>Rank</p></div>
                <div><p style={{ fontSize:20,fontWeight:700,color:"#064E3B",margin:0 }}>{profile?.hourly_rate}</p><p style={{ fontSize:11,color:"#888",margin:"4px 0 0" }}>ETB/hr</p></div>
              </div>

              <div style={{ marginBottom:14 }}>
                <p style={{ fontSize:13,fontWeight:600,color:"#064E3B",margin:"0 0 6px" }}>About</p>
                <p style={{ fontSize:13,color:"#555",margin:0,lineHeight:1.6 }}>{profile?.bio}</p>
              </div>

              <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
                {profile?.subjects?.map(s=>(<span key={s} style={{ background:"#ECFDF5",color:"#064E3B",borderRadius:20,padding:"6px 14px",fontSize:12,fontWeight:500,border:"1px solid #d1fae5" }}>#{s}</span>))}
                {profile?.grade_levels?.map(g=>(<span key={g} style={{ background:"#FEF9C3",color:"#854D0E",borderRadius:20,padding:"6px 14px",fontSize:12,fontWeight:500,border:"1px solid #fef08a" }}>#{g}</span>))}
              </div>
            </div>

            {/* Edit modal */}
            {editing && (
              <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:200,display:"flex",alignItems:"flex-end",justifyContent:"center" }}>
                <div style={{ background:"#fff",borderRadius:"20px 20px 0 0",padding:24,width:"100%",maxWidth:520,maxHeight:"85vh",overflowY:"auto" }}>
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20 }}>
                    <p style={{ fontSize:17,fontWeight:700,color:"#064E3B",margin:0 }}>Edit Profile</p>
                    <button onClick={()=>setEditing(false)} style={{ background:"none",border:"none",fontSize:20,cursor:"pointer",color:"#888" }}>✕</button>
                  </div>
                  {error && <div style={{ background:"#fef2f2",borderRadius:10,padding:"10px 14px",marginBottom:14,color:"#dc2626",fontSize:13 }}>{error}</div>}
                  {[
                    { label:"Full Name",val:editName,set:setEditName,type:"text" },
                    { label:"Phone Number",val:editPhone,set:(v)=>setEditPhone(v.replace(/[^0-9]/g,"")),type:"tel",maxLength:10 },
                  ].map(f=>(
                    <div key={f.label}>
                      <p style={{ fontSize:12,color:"#888",margin:"0 0 6px",textTransform:"uppercase",letterSpacing:0.5 }}>{f.label}</p>
                      <input type={f.type} value={f.val} onChange={e=>f.set(e.target.value)} maxLength={f.maxLength}
                        style={{ width:"100%",border:"1px solid #e5e7eb",borderRadius:10,padding:"10px 14px",color:"#064E3B",fontSize:14,outline:"none",boxSizing:"border-box",marginBottom:14 }}/>
                    </div>
                  ))}
                  <p style={{ fontSize:12,color:"#888",margin:"0 0 6px",textTransform:"uppercase",letterSpacing:0.5 }}>Hourly Rate (ETB)</p>
                  <input type="number" value={editRate} onChange={e=>{if(e.target.value>=0)setEditRate(e.target.value);}} onKeyDown={e=>{if(["-","e","+"].includes(e.key))e.preventDefault();}} min="0"
                    style={{ width:"100%",border:"1px solid #e5e7eb",borderRadius:10,padding:"10px 14px",color:"#064E3B",fontSize:14,outline:"none",boxSizing:"border-box",marginBottom:14 }}/>
                  <p style={{ fontSize:12,color:"#888",margin:"0 0 6px",textTransform:"uppercase",letterSpacing:0.5 }}>Bio</p>
                  <textarea value={editBio} onChange={e=>setEditBio(e.target.value)} rows={4}
                    style={{ width:"100%",border:"1px solid #e5e7eb",borderRadius:10,padding:"10px 14px",color:"#064E3B",fontSize:14,outline:"none",resize:"none",boxSizing:"border-box",marginBottom:4 }}/>
                  <p style={{ fontSize:11,color:"#aaa",margin:"0 0 14px" }}>{editBio.length} characters (minimum 50)</p>
                  <p style={{ fontSize:12,color:"#888",margin:"0 0 8px",textTransform:"uppercase",letterSpacing:0.5 }}>Subjects</p>
                  <div style={{ display:"flex",flexWrap:"wrap",gap:8,marginBottom:14 }}>
                    {SUBJECTS.map(s=><button key={s} onClick={()=>toggleEditSubject(s)} style={{ padding:"8px 14px",borderRadius:20,border:`1.5px solid ${editSubjects.includes(s)?"#064E3B":"#e5e7eb"}`,background:editSubjects.includes(s)?"#064E3B":"#fff",color:editSubjects.includes(s)?"#fff":"#444",fontSize:13,cursor:"pointer" }}>{s}</button>)}
                  </div>
                  <p style={{ fontSize:12,color:"#888",margin:"0 0 8px",textTransform:"uppercase",letterSpacing:0.5 }}>Grade Levels</p>
                  <div style={{ display:"flex",flexWrap:"wrap",gap:8,marginBottom:20 }}>
                    {GRADES.map(g=><button key={g} onClick={()=>toggleEditGrade(g)} style={{ padding:"8px 14px",borderRadius:20,border:`1.5px solid ${editGrades.includes(g)?"#064E3B":"#e5e7eb"}`,background:editGrades.includes(g)?"#064E3B":"#fff",color:editGrades.includes(g)?"#fff":"#444",fontSize:13,cursor:"pointer" }}>{g}</button>)}
                  </div>
                  <button onClick={handleSaveAll} style={{ width:"100%",background:"#064E3B",color:"#fff",border:"none",borderRadius:14,padding:"15px",fontSize:16,fontWeight:700,cursor:"pointer" }}>Save All Changes</button>
                </div>
              </div>
            )}

            <div className="fade-up-2" style={{ background:"#fff",border:"1.5px solid #D97706",borderRadius:20,padding:18,marginBottom:16,display:"flex",alignItems:"center",gap:14 }}>
              <div style={{ fontSize:28 }}>🎁</div>
              <div style={{ flex:1 }}>
                <p style={{ fontSize:13,fontWeight:700,color:"#B45309",margin:"0 0 3px" }}>Your Referral Code</p>
                <p style={{ fontSize:12,color:"#666",margin:0,lineHeight:1.5 }}>Share it — new tutors get +5 rank points, and you earn +25 when they complete their first session.</p>
                {profile?.referral_code && <p style={{ fontSize:18,fontWeight:700,color:"#064E3B",letterSpacing:1,margin:"8px 0 0",fontFamily:"monospace" }}>{profile.referral_code}</p>}
              </div>
              {profile?.referral_code ? (
                <button onClick={() => { navigator.clipboard.writeText(profile.referral_code); alert("Referral code copied!"); }}
                  style={{ background:"#F5ECD7",color:"#064E3B",border:"1px solid #064E3B",borderRadius:10,padding:"8px 14px",fontSize:12,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap" }}>
                  Copy
                </button>
              ) : (
                <button onClick={handleGenerateReferralCode}
                  style={{ background:"#064E3B",color:"#fff",border:"none",borderRadius:10,padding:"8px 14px",fontSize:12,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap" }}>
                  Generate
                </button>
              )}
            </div>

            {!profile?.verified && (
              <div className="fade-up-2" style={{ background:profile?.verification_requested?"#F0FDF4":"#FFF8EC",
                border:`1.5px solid ${profile?.verification_requested?"#6EE7B7":"#F59E0B"}`,
                borderRadius:20, padding:18, marginBottom:16, display:"flex", alignItems:"center", gap:14 }}>
                <div style={{ fontSize:28 }}>🛡️</div>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:14, fontWeight:700, color:profile?.verification_requested?"#065F46":"#B45309", margin:"0 0 3px" }}>
                    {profile?.verification_requested ? "Verification pending" : "Get verified"}
                  </p>
                  <p style={{ fontSize:12, color:"#666", margin:0, lineHeight:1.5 }}>
                    {profile?.verification_requested
                      ? "We're reviewing your request. This usually takes 1-2 days."
                      : "Verified tutors get more bookings. Request a review of your profile."}
                  </p>
                </div>
                {!profile?.verification_requested && (
                  <button onClick={handleRequestVerification}
                    style={{ background:"#064E3B", color:"#fff", border:"none", borderRadius:10,
                      padding:"9px 14px", fontSize:12, fontWeight:600, cursor:"pointer", whiteSpace:"nowrap" }}>
                    Request
                  </button>
                )}
              </div>
            )}

            <div className="fade-up-2" style={{ background:"#fff",borderRadius:20,padding:20,marginBottom:16,boxShadow:"0 4px 20px rgba(0,0,0,0.08)" }}>
              <p style={{ fontSize:15,fontWeight:700,color:"#064E3B",margin:"0 0 14px" }}>Recent Activity</p>
              {recentActivity.length===0
                ? <p style={{ color:"#aaa",fontSize:13,textAlign:"center",padding:"16px 0" }}>No recent activity yet.</p>
                : recentActivity.map((a,i)=>(
                  <div key={i} style={{ display:"flex",gap:10,alignItems:"flex-start",padding:"8px 0",borderBottom:i<recentActivity.length-1?"1px solid #f5f5f5":"none" }}>
                    <span style={{ fontSize:16 }}>{a.icon}</span>
                    <div>
                      <p style={{ fontSize:13,color:"#444",margin:0 }}>{a.text}</p>
                      <p style={{ fontSize:11,color:"#aaa",margin:"2px 0 0" }}>{new Date(a.date).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))
              }
            </div>

            <div className="fade-up-2" style={{ background:"#064E3B",borderRadius:20,padding:20,marginBottom:16 }}>
              <p style={{ fontSize:15,fontWeight:700,color:"#F5ECD7",margin:"0 0 14px" }}>This Month</p>
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,textAlign:"center" }}>
                <div><p style={{ fontSize:20,fontWeight:700,color:"#fff",margin:0 }}>{sessionsThisMonth}</p><p style={{ fontSize:11,color:"#888",margin:"4px 0 0" }}>Sessions completed</p></div>
                <div><p style={{ fontSize:20,fontWeight:700,color:"#D97706",margin:0 }}>{earningsThisMonth} ETB</p><p style={{ fontSize:11,color:"#888",margin:"4px 0 0" }}>Est. earnings*</p></div>
              </div>
              <p style={{ fontSize:10,color:"#bbb",margin:"10px 0 0" }}>*Estimated from completed sessions at your hourly rate.</p>
            </div>

            {demandSubjects.length > 0 && (
              <div className="fade-up-2" style={{ background:"#fff",borderRadius:20,padding:20,marginBottom:16,boxShadow:"0 4px 20px rgba(0,0,0,0.08)" }}>
                <p style={{ fontSize:15,fontWeight:700,color:"#064E3B",margin:"0 0 6px" }}>📈 In Demand Right Now</p>
                <p style={{ fontSize:12,color:"#888",margin:"0 0 12px" }}>Consider adding these subjects to your profile.</p>
                <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
                  {demandSubjects.map(d=>(
                    <span key={d.subject} style={{ background:"#FEF9C3",color:"#854D0E",borderRadius:20,padding:"6px 14px",fontSize:12,fontWeight:500,border:"1px solid #fef08a" }}>{d.subject} · {d.count}</span>
                  ))}
                </div>
              </div>
            )}

            <div className="fade-up-2" style={{ background:"#fff",borderRadius:20,padding:20,marginBottom:16,boxShadow:"0 4px 20px rgba(0,0,0,0.08)" }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14 }}>
                <p style={{ fontSize:15,fontWeight:700,color:"#064E3B",margin:0 }}>Availability</p>
                {!editingAvailability && <button onClick={()=>{setAvailability(profile?.availability||{});setEditingAvailability(true);}} style={{ fontSize:12,color:"#888",background:"none",border:"none",cursor:"pointer" }}>✏️ Edit</button>}
              </div>
              {editingAvailability ? (
                <div>
                  {DAYS.map(day=>(
                    <div key={day} style={{ marginBottom:10 }}>
                      <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:4 }}>
                        <input type="checkbox" checked={!!availability[day]} onChange={()=>toggleDay(day)} style={{ width:16,height:16,accentColor:"#064E3B" }}/>
                        <span style={{ color:"#064E3B",fontSize:14,fontWeight:500 }}>{day}</span>
                      </div>
                      {availability[day] && (
                        <div style={{ display:"flex",gap:12,marginLeft:26 }}>
                          {["from","to"].map(k=>(
                            <div key={k}>
                              <p style={{ fontSize:11,color:"#888",margin:"0 0 4px",textTransform:"capitalize" }}>{k}</p>
                              <input type="time" value={availability[day][k]} onChange={e=>setAvailability(prev=>({...prev,[day]:{...prev[day],[k]:e.target.value}}))}
                                style={{ border:"1px solid #e5e7eb",borderRadius:8,padding:"6px 10px",color:"#064E3B",fontSize:13 }}/>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  <div style={{ display:"flex",gap:8,marginTop:14 }}>
                    <button onClick={handleAvailabilityUpdate} style={{ flex:1,background:"#064E3B",color:"#fff",border:"none",borderRadius:10,padding:"10px",fontSize:13,fontWeight:600,cursor:"pointer" }}>Save</button>
                    <button onClick={()=>setEditingAvailability(false)} style={{ flex:1,background:"none",border:"1px solid #e5e7eb",borderRadius:10,padding:"10px",fontSize:13,cursor:"pointer",color:"#666" }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div>
                  {profile?.availability && Object.keys(profile.availability).filter(d=>profile.availability[d]).length > 0
                    ? Object.entries(profile.availability).filter(([_,v])=>v).map(([day,times])=>(
                      <div key={day} style={{ display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid #f5f5f5" }}>
                        <p style={{ color:"#064E3B",fontSize:13,fontWeight:500,margin:0 }}>{day}</p>
                        <p style={{ color:"#888",fontSize:13,margin:0 }}>{times.from} — {times.to}</p>
                      </div>
                    ))
                    : <p style={{ color:"#aaa",fontSize:13,textAlign:"center",padding:"16px 0" }}>No availability set yet</p>
                  }
                </div>
              )}
            </div>

            <div className="fade-up-3" style={{ background:"#064E3B",borderRadius:20,padding:20,marginBottom:16 }}>
              <p style={{ fontSize:13,fontWeight:700,color:"#F5ECD7",margin:"0 0 14px" }}>የኔTutor at a Glance</p>
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,textAlign:"center" }}>
                <div><p style={{ fontSize:18,fontWeight:700,color:"#fff",margin:0 }}>{platformStats.activeTutors??"—"}</p><p style={{ fontSize:10,color:"rgba(255,255,255,0.7)",margin:"4px 0 0" }}>Active tutors</p></div>
                <div><p style={{ fontSize:18,fontWeight:700,color:"#fff",margin:0 }}>{platformStats.studentsThisMonth??"—"}</p><p style={{ fontSize:10,color:"rgba(255,255,255,0.7)",margin:"4px 0 0" }}>Students helped</p></div>
                <div><p style={{ fontSize:14,fontWeight:700,color:"#D97706",margin:0 }}>Soon</p><p style={{ fontSize:10,color:"rgba(255,255,255,0.7)",margin:"4px 0 0" }}>Avg. response time</p></div>
              </div>
            </div>

            <div className="fade-up-3" style={{ background:"#fff",borderRadius:20,padding:20,marginBottom:16,boxShadow:"0 4px 20px rgba(0,0,0,0.08)" }}>
              <p style={{ fontSize:15,fontWeight:700,color:"#064E3B",margin:"0 0 14px" }}>Support</p>
              <a href="mailto:support@yenetutor.com" style={{ display:"block",color:"#444",fontSize:13,textDecoration:"none",padding:"8px 0",borderBottom:"1px solid #f5f5f5" }}>Contact Support</a>
              <a href="/faq" style={{ display:"block",color:"#444",fontSize:13,textDecoration:"none",padding:"8px 0",borderBottom:"1px solid #f5f5f5" }}>FAQs</a>
              <a href="/terms" style={{ display:"block",color:"#444",fontSize:13,textDecoration:"none",padding:"8px 0" }}>Terms of Service</a>
            </div>

            <button onClick={()=>{localStorage.clear();window.location.href="/login";}}
              style={{ width:"100%",background:"#fff",color:"#EF4444",border:"1.5px solid #FEE2E2",borderRadius:14,padding:"14px",fontSize:14,fontWeight:600,cursor:"pointer",marginBottom:16 }}>
              Sign Out
            </button>
          </div>
        )}

        {/* ── BOOKINGS TAB ──────────────────────────────────────────────── */}
        {activeTab === "bookings" && (
          <div className="fade-up">
            {pendingCount > 0 && (
              <div style={{ background:"#FFF8EC",border:"1.5px solid #F59E0B",borderRadius:14,padding:"12px 16px",marginBottom:16,display:"flex",alignItems:"center",gap:12 }}>
                <div style={{ width:10,height:10,borderRadius:"50%",background:"#F59E0B",animation:"pulse 1.5s ease-in-out infinite",flexShrink:0 }}/>
                <p style={{ fontSize:13,color:"#B45309",fontWeight:600,margin:0 }}>
                  {pendingCount} new booking request{pendingCount>1?"s":""} waiting — pinned at top
                </p>
              </div>
            )}

            <div style={{ background:"#fff",borderRadius:20,padding:20,boxShadow:"0 4px 20px rgba(0,0,0,0.08)" }}>
              <p style={{ fontSize:15,fontWeight:700,color:"#064E3B",margin:"0 0 14px" }}>Bookings</p>
              {sortedBookings.length === 0
                ? <p style={{ color:"#aaa",fontSize:13,textAlign:"center",padding:"20px 0" }}>No bookings yet — students will find you soon!</p>
                : sortedBookings.map(booking => {
                  const isPending = booking.status === "pending";
                  const isConfirmed = booking.status === "confirmed";
                  const studentName = booking.students?.users?.full_name || "Unknown Student";
                  return (
                    <div key={booking.id}
                      style={{ border:`1.5px solid ${isPending?"#F59E0B":isConfirmed?"#10B981":"#f0f0f0"}`,borderRadius:14,padding:14,marginBottom:12,background:isPending?"#FFFBF0":isConfirmed?"#F0FDF4":"#fff" }}>

                      {isPending && (
                        <div style={{ display:"flex",alignItems:"center",gap:6,marginBottom:10,background:"#FFF8EC",borderRadius:8,padding:"5px 10px" }}>
                          <div style={{ width:7,height:7,borderRadius:"50%",background:"#F59E0B",animation:"pulse 1.5s ease-in-out infinite" }}/>
                          <span style={{ fontSize:11,color:"#B45309",fontWeight:700 }}>📌 New request — needs your response</span>
                        </div>
                      )}
                      {isConfirmed && (
                        <div style={{ display:"flex",alignItems:"center",gap:6,marginBottom:10,background:"#ECFDF5",borderRadius:8,padding:"5px 10px" }}>
                          <div style={{ width:7,height:7,borderRadius:"50%",background:"#10B981" }}/>
                          <span style={{ fontSize:11,color:"#065F46",fontWeight:700 }}>✅ Active session — in progress</span>
                        </div>
                      )}

                      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10 }}>
                        <div>
                          <p style={{ fontWeight:700,fontSize:15,color:"#064E3B",margin:"0 0 3px" }}>{studentName}</p>
                          <p style={{ fontSize:12,color:"#888",margin:"0 0 2px" }}>{booking.subject}</p>
                          <p style={{ fontSize:12,color:"#888",margin:"0 0 2px" }}>{booking.session_type==="face_to_face"?"Face to Face":"Online"}</p>
                          <p style={{ fontSize:12,color:"#888",margin:0 }}>{new Date(booking.date_time).toLocaleString()}</p>
                        </div>
                        <span style={{ fontSize:11,padding:"4px 10px",borderRadius:20,fontWeight:500,background:booking.status==="pending"?"#FEF9C3":booking.status==="confirmed"?"#ECFDF5":booking.status==="completed"?"#DCFCE7":"#FEE2E2",color:booking.status==="pending"?"#854D0E":booking.status==="confirmed"?"#064E3B":booking.status==="completed"?"#166534":"#991B1B" }}>
                          {booking.status}
                        </span>
                      </div>

                      {booking.sessions_per_month > 0 && (
                        <div style={{ background:"#F5ECD7",borderRadius:10,padding:"8px 12px",marginBottom:10 }}>
                          <div style={{ display:"flex",justifyContent:"space-between" }}>
                            <span style={{ fontSize:12,color:"#555" }}>Monthly plan</span>
                            <span style={{ fontSize:12,fontWeight:600,color:"#064E3B" }}>{booking.sessions_per_month} sessions · {booking.monthly_total?.toLocaleString()} ETB</span>
                          </div>
                          {booking.duration_months > 0 && (
                            <div style={{ display:"flex",justifyContent:"space-between",marginTop:4 }}>
                              <span style={{ fontSize:12,color:"#555" }}>Duration</span>
                              <span style={{ fontSize:12,fontWeight:600,color:"#064E3B" }}>{booking.duration_months} month{booking.duration_months>1?"s":""}</span>
                            </div>
                          )}
                          {booking.session_days?.length > 0 && (
                            <p style={{ fontSize:11,color:"#888",margin:"4px 0 0" }}>{booking.session_days.join(", ")}</p>
                          )}
                        </div>
                      )}

                      {booking.status === "pending" && (
                        <div>
                          <button onClick={()=>handleBookingAction(booking.id,"confirmed")}
                            style={{ width:"100%",background:"#064E3B",color:"#fff",border:"none",borderRadius:10,padding:"10px",fontSize:13,fontWeight:600,cursor:"pointer",marginBottom:8 }}>
                            ✅ Accept Booking
                          </button>
                          {declineId === booking.id ? (
                            <div>
                              <textarea value={declineReason} onChange={e=>setDeclineReason(e.target.value)} placeholder="Reason for declining..." rows={2}
                                style={{ width:"100%",border:"1px solid #e5e7eb",borderRadius:10,padding:"10px",color:"#064E3B",fontSize:13,outline:"none",resize:"none",boxSizing:"border-box",marginBottom:8 }}/>
                              <div style={{ display:"flex",gap:6 }}>
                                <button onClick={()=>handleDecline(booking.id)} style={{ flex:1,background:"#dc2626",color:"#fff",border:"none",borderRadius:10,padding:"8px",fontSize:13,cursor:"pointer" }}>Confirm Decline</button>
                                <button onClick={()=>{setDeclineId(null);setDeclineReason("");}} style={{ flex:1,background:"none",border:"1px solid #e5e7eb",borderRadius:10,padding:"8px",fontSize:13,cursor:"pointer",color:"#666" }}>Cancel</button>
                              </div>
                            </div>
                          ) : (
                            <button onClick={()=>setDeclineId(booking.id)}
                              style={{ width:"100%",background:"transparent",color:"#dc2626",border:"1px solid #fecaca",borderRadius:10,padding:"8px",fontSize:13,cursor:"pointer" }}>
                              ✕ Decline Booking
                            </button>
                          )}
                        </div>
                      )}
                      
                      {booking.status === "confirmed" && (
                        <>
                          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
                            background:booking.payment_status==="paid"?"#ECFDF5":"#FFF8EC",
                            borderRadius:10, padding:"8px 12px", marginBottom:8 }}>
                            <span style={{ fontSize:12, fontWeight:600,
                              color:booking.payment_status==="paid"?"#065F46":"#B45309" }}>
                              {booking.payment_status==="paid" ? "💰 Paid this cycle" : "⏳ Payment pending"}
                            </span>
                            {booking.payment_status!=="paid" && (
                              <button onClick={() => handleMarkPaid(booking.id)}
                                style={{ background:"#064E3B", color:"#fff", border:"none", borderRadius:8,
                                  padding:"5px 10px", fontSize:11, fontWeight:600, cursor:"pointer" }}>
                                Mark Paid
                              </button>
                            )}
                          </div>
                          <button onClick={() => setChatBooking(booking)}
                            style={{ width:"100%", background:"#F0FDF4", color:"#064E3B",
                              border:"1.5px solid #D1FAE5", borderRadius:10, padding:"10px",
                              fontSize:13, fontWeight:600, cursor:"pointer", marginBottom:8,
                              position:"relative" }}>
                            💬 Message {booking.students?.users?.full_name?.split(" ")[0]}
                            {unreadCounts[booking.id] > 0 && (
                              <span style={{ position:"absolute", top:-6, right:-6, background:"#D97706",
                                color:"#fff", borderRadius:"50%", width:18, height:18, fontSize:10,
                                display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700 }}>
                                {unreadCounts[booking.id]}
                              </span>
                            )}
                          </button>
                          <SessionTimer booking={booking} onComplete={()=>handleBookingAction(booking.id,"completed")} onStart={handleStartSession}/>
                        </>
                      )}
                    </div>
                  );
                })
              }
            </div>
          </div>
        )}

        {/* ── JOBS TAB ──────────────────────────────────────────────────── */}
        {activeTab === "jobs" && (
          <div className="fade-up">
            <div style={{ background:"linear-gradient(135deg,#064E3B 0%,#0a6648 100%)",borderRadius:16,padding:"16px 20px",marginBottom:16 }}>
              <p style={{ color:"#fff",fontSize:16,fontWeight:700,margin:"0 0 4px" }}>📢 Student Requests</p>
              <p style={{ color:"rgba(255,255,255,0.7)",fontSize:12,margin:0 }}>Browse open requests and place your best bid to win the job</p>
            </div>

            {jobsLoading && (
              <div style={{ textAlign:"center",padding:"40px 0" }}>
                <p style={{ color:"#888",fontSize:14 }}>Loading requests…</p>
              </div>
            )}

            {!jobsLoading && jobPosts.length === 0 && (
              <div style={{ textAlign:"center",padding:"48px 24px",background:"#fff",borderRadius:18,boxShadow:"0 2px 10px rgba(0,0,0,0.05)" }}>
                <div style={{ fontSize:48,marginBottom:12 }}>📭</div>
                <p style={{ color:"#374151",fontWeight:600,fontSize:15,margin:"0 0 6px" }}>No open requests right now</p>
                <p style={{ color:"#9CA3AF",fontSize:13,margin:0 }}>Check back soon — new ones get posted daily</p>
              </div>
            )}

            {!jobsLoading && jobPosts.map(job => {
              const alreadyApplied = myApplications.includes(job.id);
              const tutorZone = profile?.zone;
              const studentZone = job.zone;
              const zDiff = tutorZone && studentZone ? Math.abs(tutorZone - studentZone) : null;
              const tFee = zDiff === null ? null : zDiff === 0 ? 50 : zDiff === 1 ? 100 : 150;
              const studentName = job.students?.users?.full_name ?? job.students?.[0]?.users?.full_name ?? null;
              return (
                <div key={job.id} style={{ background:"#fff",borderRadius:18,padding:"18px",marginBottom:12,boxShadow:"0 2px 10px rgba(0,0,0,0.05)",border:alreadyApplied?"1.5px solid #10B981":"1.5px solid transparent" }}>
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12 }}>
                    <div>
                      {studentName && (
                        <p style={{ fontSize:13,color:"#888",margin:"0 0 4px",display:"flex",alignItems:"center",gap:6 }}>
                          <span style={{ width:22,height:22,borderRadius:"50%",background:"#064E3B",display:"inline-flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:10,fontWeight:700,flexShrink:0 }}>
                            {studentName.charAt(0)}
                          </span>
                          {studentName}
                        </p>
                      )}
                      <p style={{ fontSize:16,fontWeight:700,color:"#064E3B",margin:"0 0 4px" }}>{job.subject}</p>
                      <p style={{ fontSize:13,color:"#888",margin:0 }}>{job.grade_level}</p>
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <p style={{ fontSize:15,fontWeight:700,color:"#064E3B",margin:"0 0 2px" }}>
                        {job.budget_min?.toLocaleString()}–{job.budget_max?.toLocaleString()} <span style={{ fontSize:11,fontWeight:400,color:"#9CA3AF" }}>ETB/mo</span>
                      </p>
                      <p style={{ fontSize:12,color:"#9CA3AF",margin:0 }}>{job.days_per_week}x / week</p>
                    </div>
                  </div>

                  {job.sub_city && (
                    <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:10 }}>
                      <span style={{ fontSize:13 }}>📍</span>
                      <span style={{ fontSize:13,color:"#555" }}>{job.sub_city} · Zone {job.zone}</span>
                      {tFee !== null && (
                        <span style={{ marginLeft:"auto",fontSize:11,background:tFee<=50?"#ECFDF5":"#FEF9C3",color:tFee<=50?"#065F46":"#713F12",borderRadius:6,padding:"2px 8px",fontWeight:600 }}>
                          🚗 {tFee} ETB transport
                        </span>
                      )}
                    </div>
                  )}

                  {job.notes && (
                    <div style={{ background:"#F9FAFB",borderRadius:10,padding:"10px 12px",marginBottom:12,borderLeft:"3px solid #E5E7EB" }}>
                      <p style={{ fontSize:12,color:"#555",margin:0,fontStyle:"italic",lineHeight:1.5 }}>{job.notes}</p>
                    </div>
                  )}

                  <p style={{ fontSize:11,color:"#9CA3AF",margin:"0 0 12px" }}>
                    Posted {new Date(job.created_at).toLocaleDateString("en-US",{month:"short",day:"numeric"})}
                  </p>

                  {alreadyApplied ? (
                    <div style={{ background:"#ECFDF5",borderRadius:12,padding:"12px",textAlign:"center" }}>
                      <p style={{ fontSize:13,color:"#065F46",fontWeight:600,margin:0 }}>✅ You applied · Waiting for student response</p>
                    </div>
                  ) : (
                    <button onClick={()=>setApplyingJob(job)}
                      style={{ width:"100%",background:"#064E3B",color:"#fff",border:"none",borderRadius:12,padding:"13px",fontSize:14,fontWeight:700,cursor:"pointer" }}>
                      Apply & Place Bid →
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── REVIEWS TAB ───────────────────────────────────────────────── */}
        {activeTab === "reviews" && (
          <div className="fade-up">
            <div style={{ background:"#fff",borderRadius:20,padding:20,boxShadow:"0 4px 20px rgba(0,0,0,0.08)" }}>
              <p style={{ fontSize:15,fontWeight:700,color:"#064E3B",margin:"0 0 14px" }}>Student Reviews ({ratings.length})</p>
              {ratings.length === 0
                ? <p style={{ color:"#aaa",fontSize:13,textAlign:"center",padding:"20px 0" }}>No reviews yet</p>
                : ratings.map((r,i)=>(
                  <div key={i} style={{ borderBottom:i<ratings.length-1?"1px solid #f5f5f5":"none",paddingBottom:12,marginBottom:12 }}>
                    <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4 }}>
                      <p style={{ fontSize:13,fontWeight:500,color:"#064E3B",margin:0 }}>{r.students?.users?.full_name??"Student"}</p>
                      <span style={{ color:"#D97706",fontSize:13 }}>{"★".repeat(r.score)}{"☆".repeat(5-r.score)}</span>
                    </div>
                    {r.feedback_text && <p style={{ fontSize:13,color:"#666",margin:0 }}>"{r.feedback_text}"</p>}
                  </div>
                ))
              }
            </div>
          </div>
        )}
      </div>

      {/* Bottom nav */}
      <div style={{ position:"fixed",bottom:0,left:0,right:0,background:"#fff",borderTop:"1px solid #f0f0f0",padding:"10px 0 14px",display:"flex",justifyContent:"space-around",boxShadow:"0 -4px 16px rgba(0,0,0,0.06)",zIndex:100 }}>
        {[
          { id:"profile",icon:"👤",label:"Profile" },
          { id:"bookings",icon:"📅",label:"Bookings" },
          { id:"jobs",icon:"📢",label:"Jobs" },
          { id:"reviews",icon:"⭐",label:"Reviews" },
        ].map(tab=>(
          <button key={tab.id} onClick={()=>setActiveTab(tab.id)}
            style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:4,background:"none",border:"none",cursor:"pointer",position:"relative",padding:"4px 12px" }}>
            <span style={{ fontSize:20 }}>{tab.icon}</span>
            {tab.id==="bookings"&&pendingCount>0&&(
              <div style={{ position:"absolute",top:-2,right:4,width:16,height:16,background:"#D97706",borderRadius:"50%",fontSize:10,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700 }}>{pendingCount}</div>
            )}
            <span style={{ fontSize:11,color:activeTab===tab.id?"#064E3B":"#aaa",fontWeight:activeTab===tab.id?700:400 }}>{tab.label}</span>
            {activeTab===tab.id&&<div style={{ position:"absolute",bottom:-14,width:24,height:3,background:"#064E3B",borderRadius:2 }}/>}
          </button>
        ))}
      </div>

      {chatBooking && (
        <ChatWindow
          bookingId={chatBooking.id}
          currentUserId={localStorage.getItem("user_id")}
          otherPersonName={chatBooking.students?.users?.full_name}
          onClose={() => setChatBooking(null)}
        />
      )}
    </main>
  );
}