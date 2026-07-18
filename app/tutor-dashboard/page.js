"use client";
import { useState, useEffect, useMemo } from "react";
import { supabase } from "../supabaseClient";
import ChatWindow from "../ChatWindow";
import NotificationBell from "../NotificationBell";

const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const SUBJECTS = ["Math","English","Physics","Chemistry","Biology","History","Geography"];
const GRADES = ["Grade 1","Grade 2","Grade 3","Grade 4","Grade 5","Grade 6","Grade 7","Grade 8","Grade 9","Grade 10","Grade 11","Grade 12"];
const PLATFORM_FEE_RATE = 0.10; // 10% commission per completed session
const REFERRAL_BONUS_ETB = 50;


function SessionTimer({ booking, studentName, onFinish, onCancelSession, onStart, walletBalance, tutorHourlyRate }) {
  // Calculate session fee to check if they can afford to start
  const sessionRate = booking?.sessions_per_month ? (booking.monthly_total||0)/booking.sessions_per_month : (tutorHourlyRate||0);
  const requiredFee = Math.round(sessionRate * PLATFORM_FEE_RATE);
  const cannotAfford = (walletBalance ?? 0) < requiredFee;

  // Counting only ever starts from the moment the student accepts — never from the tutor's click
  const anchor = booking.session_accepted ? (booking.session_accepted_at || booking.session_start_time) : null;

  const [seconds, setSeconds] = useState(() => anchor ? Math.floor((Date.now() - new Date(anchor).getTime()) / 1000) : 0);

  useEffect(() => {
    if (!anchor) { setSeconds(0); return; }
    setSeconds(Math.floor((Date.now() - new Date(anchor).getTime()) / 1000));
    const interval = setInterval(() => {
      setSeconds(Math.floor((Date.now() - new Date(anchor).getTime()) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [anchor]);

  const format = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h > 0 ? h + "h " : ""}${m}m ${sec}s`;
  };

  const done = booking.sessions_completed || 0;
  const total = booking.total_sessions || null;

  if (!booking.session_start_time) {
    return (
      <div>
        {total > 0 && (
          <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8 }}>
            <p style={{ fontSize:11,color:"#888",margin:0 }}>Sessions delivered</p>
            <p style={{ fontSize:11,fontWeight:700,color:"#064E3B",margin:0 }}>{done} / {total}</p>
          </div>
        )}
        <button onClick={() => onStart(booking.id)}
          disabled={cannotAfford}
          style={{ width:"100%",background:cannotAfford?"#e5e7eb":"#064E3B",color:cannotAfford?"#9ca3af":"#fff",border:"none",borderRadius:10,padding:"10px",fontSize:13,fontWeight:600,cursor:cannotAfford?"not-allowed":"pointer" }}>
          {cannotAfford ? `⚠️ Top up at least ${requiredFee} ETB to start` : "▶ Start Session"}
        </button>
      </div>
    );
  }

  // Requested but not yet accepted — no clock runs here, just a waiting state
  if (!booking.session_accepted) {
    return (
      <div style={{ background:"#FFF8EC",border:"1.5px solid #F59E0B",borderRadius:10,padding:"12px 14px" }}>
        <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:10 }}>
          <div style={{ width:8,height:8,borderRadius:"50%",background:"#F59E0B",animation:"pulse 1.5s ease-in-out infinite" }}/>
          <p style={{ fontSize:13,fontWeight:600,color:"#B45309",margin:0 }}>Waiting for {studentName || "student"} to accept…</p>
        </div>
        <button onClick={() => onCancelSession(booking.id)}
          style={{ width:"100%",background:"#fff",color:"#dc2626",border:"1.5px solid #fecaca",borderRadius:10,padding:"10px",fontSize:13,fontWeight:600,cursor:"pointer" }}>
          Cancel request
        </button>
      </div>
    );
  }

  return (
    <div style={{ background:"#ECFDF5",borderRadius:10,padding:"12px 14px" }}>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10 }}>
        <div style={{ display:"flex",alignItems:"center",gap:8 }}>
          <div style={{ width:8,height:8,borderRadius:"50%",background:"#16a34a",animation:"pulse 1s ease-in-out infinite" }}/>
          <p style={{ fontSize:13,fontWeight:600,color:"#064E3B",margin:0 }}>
            {booking.session_accepted ? "Session in progress" : "Waiting for student to accept…"}
          </p>
        </div>
        <p style={{ fontSize:16,fontWeight:700,color:"#064E3B",margin:0,fontFamily:"monospace" }}>{format(seconds)}</p>
      </div>
      <div style={{ display:"flex",gap:8 }}>
        <button onClick={() => onCancelSession(booking.id)}
          style={{ flex:1,background:"#fff",color:"#dc2626",border:"1.5px solid #fecaca",borderRadius:10,padding:"10px",fontSize:13,fontWeight:600,cursor:"pointer" }}>
          ✕ Cancel
        </button>
        <button onClick={() => onFinish(booking.id)}
          style={{ flex:2,background:"#16a34a",color:"#fff",border:"none",borderRadius:10,padding:"10px",fontSize:13,fontWeight:600,cursor:"pointer" }}>
          ✓ Finish Session
        </button>
      </div>
      {total > 0 && <p style={{ fontSize:11,color:"#888",margin:"8px 0 0",textAlign:"center" }}>{done} of {total} sessions delivered so far</p>}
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
    <div style={{ position:"fixed",inset:0,background:"rgba(4,20,15,0.65)",backdropFilter:"blur(6px)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:16 }}>
      <div style={{ background:"linear-gradient(160deg, #0a3d2c 0%, #06231a 100%)",borderRadius:28,width:"100%",maxWidth:480,maxHeight:"90vh",boxShadow:"0 30px 80px rgba(0,0,0,0.5)",position:"relative",overflow:"hidden" }}>
        <div style={{ position:"absolute",width:220,height:220,borderRadius:"50%",background:"#10b981",top:-60,left:-60,filter:"blur(60px)",opacity:0.25,pointerEvents:"none" }}/>
        <div style={{ position:"absolute",width:170,height:170,borderRadius:"50%",background:"#C9A25A",bottom:-60,right:-60,filter:"blur(60px)",opacity:0.2,pointerEvents:"none" }}/>
        <div style={{ position:"relative",padding:24,maxHeight:"90vh",overflowY:"auto" }}>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16 }}>
            <p style={{ fontSize:18,fontWeight:700,color:"#fff",margin:0 }}>Apply & Place Your Bid</p>
            <button onClick={onClose} style={{ background:"rgba(255,255,255,0.15)",border:"none",borderRadius:"50%",width:32,height:32,fontSize:16,cursor:"pointer",color:"#fff" }}>✕</button>
          </div>

          <div style={{ background:"rgba(255,255,255,0.12)",backdropFilter:"blur(16px)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:16,padding:"12px 14px",marginBottom:16 }}>
            <p style={{ fontSize:14,fontWeight:700,color:"#fff",margin:"0 0 4px" }}>
              {job.students?.users?.full_name ? `${job.students.users.full_name} — ` : ""}{job.subject} · {job.grade_level}
            </p>
            <p style={{ fontSize:13,color:"rgba(255,255,255,0.75)",margin:"0 0 2px" }}>{job.days_per_week}x/week · {sessionsPerMonth} sessions/month</p>
            <p style={{ fontSize:13,color:"rgba(255,255,255,0.75)",margin:"0 0 2px" }}>Budget: {job.budget_min?.toLocaleString()}–{job.budget_max?.toLocaleString()} ETB/mo</p>
            {job.sub_city && <p style={{ fontSize:12,color:"rgba(255,255,255,0.6)",margin:0 }}>📍 {job.sub_city} (Zone {job.zone})</p>}
            {job.notes && <p style={{ fontSize:12,color:"rgba(255,255,255,0.7)",fontStyle:"italic",margin:"6px 0 0" }}>{job.notes}</p>}
          </div>

          {error && <div style={{ background:"rgba(239,68,68,0.2)",border:"1px solid rgba(252,165,165,0.4)",borderRadius:10,padding:"10px 14px",marginBottom:12,color:"#FCA5A5",fontSize:13 }}>{error}</div>}

          <div style={{ background:"rgba(255,255,255,0.12)",backdropFilter:"blur(16px)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:16,padding:16,marginBottom:14 }}>
            <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:"0 0 8px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Your Monthly Rate (ETB)</p>
            <div style={{ border:"1px solid rgba(255,255,255,0.3)",borderRadius:10,padding:"11px 14px",marginBottom:8,display:"flex",alignItems:"center",gap:10,background:"rgba(255,255,255,0.92)" }}>
              <span style={{ fontSize:18 }}>💰</span>
              <input type="number" value={bidAmount} onChange={e=>setBidAmount(e.target.value)} onKeyDown={e=>["-","e","+"].includes(e.key)&&e.preventDefault()} placeholder="e.g. 3000" min="0"
                style={{ border:"none",outline:"none",fontSize:17,fontWeight:700,color:"#064E3B",width:"100%",background:"transparent" }}/>
              <span style={{ fontSize:13,color:"#666",whiteSpace:"nowrap" }}>ETB/mo</span>
            </div>

            {budgetMid && (
              <div style={{ display:"flex",gap:8,flexWrap:"wrap" }}>
                {[job.budget_min, budgetMid, job.budget_max].filter(Boolean).map((v,i)=>(
                  <button key={i} onClick={()=>setBidAmount(v)}
                    style={{ flex:1,padding:"7px",borderRadius:8,border:`1.5px solid ${parseInt(bidAmount)===v?"#C9A25A":"rgba(255,255,255,0.3)"}`,background:parseInt(bidAmount)===v?"#C9A25A":"rgba(255,255,255,0.1)",color:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",textAlign:"center" }}>
                    {v.toLocaleString()}
                    <div style={{ fontSize:10,opacity:0.8,fontWeight:400 }}>{i===0?"Min":i===1?"Mid":"Max"}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ background:"rgba(255,255,255,0.12)",backdropFilter:"blur(16px)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:16,padding:16,marginBottom:16 }}>
            <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:"0 0 8px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Your message to the student</p>
            <textarea value={message} onChange={e=>setMessage(e.target.value)} placeholder="Introduce yourself and explain why you're a great fit for this student..." rows={4}
              style={{ width:"100%",border:"1px solid rgba(255,255,255,0.3)",borderRadius:10,padding:"11px 14px",fontSize:14,color:"#111",outline:"none",resize:"none",boxSizing:"border-box",lineHeight:1.6,background:"rgba(255,255,255,0.92)" }}/>
          </div>

          <button onClick={handleApply} disabled={loading}
            style={{ width:"100%",background:"#C9A25A",color:"#fff",border:"none",borderRadius:14,padding:"15px",fontSize:16,fontWeight:700,cursor:"pointer",opacity:loading?0.7:1,boxShadow:"0 4px 14px rgba(217,119,6,0.4)" }}>
            {loading?"Sending…":`Send Bid — ${bidAmount ? parseInt(bidAmount).toLocaleString() : "?"} ETB/mo`}
          </button>
        </div>
      </div>
    </div>
  );
}
function TopUpModal({ tutorId, onClose, onSubmitted }) {
  const [amount, setAmount] = useState("");
  const [provider, setProvider] = useState("telebirr");
  const [referenceNote, setReferenceNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!amount || amount <= 0) { setError("Enter a valid amount."); return; }
    if (!referenceNote.trim()) { setError("Enter the transaction reference/note."); return; }
    setLoading(true);
    const { data, error: err } = await supabase.from("wallet_topup_requests").insert([{
      tutor_id: tutorId,
      amount: parseInt(amount),
      provider,
      reference_note: referenceNote.trim(),
      status: "pending",
    }]).select().single();
    if (err) { setError(err.message); setLoading(false); return; }
    setLoading(false);
    onSubmitted(data);
  };

  return (
    <div style={{ position:"fixed",inset:0,background:"rgba(2,10,8,0.82)",backdropFilter:"blur(10px)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:16 }}>
      <div style={{ background:"linear-gradient(160deg, #124b37 0%, #0a2e22 100%)",borderRadius:28,width:"100%",maxWidth:480,maxHeight:"90vh",boxShadow:"0 30px 90px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.12)",position:"relative",overflow:"hidden" }}>
        <div style={{ position:"absolute",width:220,height:220,borderRadius:"50%",background:"#10b981",top:-60,left:-60,filter:"blur(60px)",opacity:0.25,pointerEvents:"none" }}/>
        <div style={{ position:"absolute",width:170,height:170,borderRadius:"50%",background:"#d97706",bottom:-60,right:-60,filter:"blur(60px)",opacity:0.2,pointerEvents:"none" }}/>
        <div style={{ position:"relative",padding:24,maxHeight:"90vh",overflowY:"auto" }}>

          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16 }}>
            <p style={{ fontSize:18,fontWeight:700,color:"#fff",margin:0 }}>Top Up Wallet</p>
            <button onClick={onClose} style={{ background:"rgba(255,255,255,0.15)",border:"none",borderRadius:"50%",width:32,height:32,fontSize:16,cursor:"pointer",color:"#fff" }}>✕</button>
          </div>

          <div style={{ background:"linear-gradient(135deg, #F5ECD7 0%, #EADFC3 100%)",borderRadius:16,padding:"14px 16px",marginBottom:16,boxShadow:"0 10px 25px rgba(0,0,0,0.15)" }}>
            <p style={{ fontSize:12,color:"rgba(6,78,59,0.75)",margin:0,lineHeight:1.6 }}>
              Send the amount via Telebirr or CBE Birr, then submit the details below. An admin will review and credit your wallet within 1–2 days.
            </p>
          </div>

          {error && <div style={{ background:"rgba(239,68,68,0.2)",border:"1px solid rgba(252,165,165,0.4)",borderRadius:10,padding:"10px 14px",marginBottom:14,color:"#FCA5A5",fontSize:13 }}>{error}</div>}

          <div style={{ background:"rgba(255,255,255,0.12)",backdropFilter:"blur(16px)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:16,padding:16,marginBottom:14 }}>
            <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:"0 0 8px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Amount (ETB)</p>
            <input type="number" value={amount} onChange={e=>setAmount(e.target.value)} onKeyDown={e=>["-","e","+"].includes(e.key)&&e.preventDefault()} placeholder="e.g. 300" min="0"
              style={{ width:"100%",border:"1px solid rgba(255,255,255,0.3)",borderRadius:10,padding:"11px 14px",fontSize:16,fontWeight:700,color:"#064E3B",outline:"none",boxSizing:"border-box",marginBottom:14,background:"rgba(255,255,255,0.92)" }}/>

            <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:"0 0 8px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Provider</p>
            <div style={{ display:"flex",gap:10 }}>
              {["telebirr","cbe_birr"].map(p=>(
                <button key={p} onClick={()=>setProvider(p)}
                  style={{ flex:1,padding:"10px",borderRadius:10,border:`1.5px solid ${provider===p?"#d97706":"rgba(255,255,255,0.3)"}`,background:provider===p?"#d97706":"rgba(255,255,255,0.1)",color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer" }}>
                  {p==="telebirr"?"Telebirr":"CBE Birr"}
                </button>
              ))}
            </div>
          </div>

          <div style={{ background:"rgba(255,255,255,0.12)",backdropFilter:"blur(16px)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:16,padding:16,marginBottom:16 }}>
            <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:"0 0 8px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Transaction reference / note</p>
            <textarea value={referenceNote} onChange={e=>setReferenceNote(e.target.value)} placeholder="e.g. Transaction ID or sender name/phone" rows={3}
              style={{ width:"100%",border:"1px solid rgba(255,255,255,0.3)",borderRadius:10,padding:"11px 14px",fontSize:14,color:"#111",outline:"none",resize:"none",boxSizing:"border-box",background:"rgba(255,255,255,0.92)" }}/>
          </div>

          <button onClick={handleSubmit} disabled={loading}
            style={{ width:"100%",background:"#d97706",color:"#fff",border:"none",borderRadius:14,padding:"15px",fontSize:16,fontWeight:700,cursor:"pointer",opacity:loading?0.7:1,boxShadow:"0 4px 14px rgba(217,119,6,0.4)" }}>
            {loading?"Submitting…":"Submit for Review"}
          </button>
        </div>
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
  const [bookingsSubTab, setBookingsSubTab] = useState("active");
  const [finishedFilter, setFinishedFilter] = useState("completed");
  const [finishedSubTab, setFinishedSubTab] = useState("completed");
  const [showTopUp, setShowTopUp] = useState(false);
  const [topUpSubmittedToast, setTopUpSubmittedToast] = useState(false);
  const [pendingTopUp, setPendingTopUp] = useState(null);
  const [showEarningsModal, setShowEarningsModal] = useState(false);
  const [receiptData, setReceiptData] = useState(null);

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
          const { data: topUpData } = await supabase
            .from("wallet_topup_requests")
            .select("*")
            .eq("tutor_id", profileData.id)
            .eq("status", "pending")
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          setPendingTopUp(topUpData || null);
        }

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
  const ratingCounts = useMemo(() => {
    const counts = {5:0,4:0,3:0,2:0,1:0};
    ratings.forEach(r => { if (counts[r.score] !== undefined) counts[r.score]++; });
    return counts;
  }, [ratings]);

  // Bookings split by lifecycle stage, each already newest-first from the DB query
  const activeBookings = useMemo(() => bookings.filter(b => b.status === "confirmed"), [bookings]);
  const upcomingRequests = useMemo(() => bookings.filter(b => b.status === "pending"), [bookings]);
  const nextSession = useMemo(() => {
    const now = new Date();
    return activeBookings
      .filter(b => b.date_time && new Date(b.date_time) > now)
      .sort((a, b) => new Date(a.date_time) - new Date(b.date_time))[0] || null;
  }, [activeBookings]);
  const finishedBookings = useMemo(() =>
    bookings
      .filter(b => b.status === "completed" || b.status === "cancelled")
      .sort((a, b) => new Date(b.date_time) - new Date(a.date_time)),
  [bookings]);
  const bookingsForSubTab = bookingsSubTab === "active" ? activeBookings : bookingsSubTab === "upcoming" ? upcomingRequests : finishedBookings.filter(b => b.status === finishedFilter);

  const pendingCount = bookings.filter(b => b.status === "pending").length;

  const { sessionsThisMonth, earningsThisMonth, earningsBreakdown } = useMemo(() => {
    let totalSessions = 0;
    let totalEarnings = 0;
    const breakdown = {};

    bookings.forEach(b => {
      // Look at active and fully completed contracts
      if (b.status === "confirmed" || b.status === "completed") {
        const sessionsDone = b.sessions_completed || 0;
        
        if (sessionsDone > 0) {
          const sessionRate = b.sessions_per_month 
            ? (b.monthly_total || 0) / b.sessions_per_month 
            : (profile?.hourly_rate || 0);
          
          const grossAmount = sessionsDone * sessionRate;
          totalSessions += sessionsDone;
          totalEarnings += grossAmount;

          const studentKey = b.student_id || b.id;
          const studentName = b.students?.users?.full_name || "Student";

          if (!breakdown[studentKey]) {
            breakdown[studentKey] = {
              id: b.id,
              name: studentName,
              sessions: 0,
              amount: 0,
              subject: b.subject,
              grade: b.grade_level,
              rate: sessionRate
            };
          }
          breakdown[studentKey].sessions += sessionsDone;
          breakdown[studentKey].amount += grossAmount;
        }
      }
    });

    return { 
      sessionsThisMonth: totalSessions, 
      earningsThisMonth: Math.round(totalEarnings),
      earningsBreakdown: Object.values(breakdown)
    };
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
  
  const wasFirstSession = (profile?.total_jobs_completed ?? 0) === 0;
  const newJobs = (profile?.total_jobs_completed ?? 0) + 1;
  const newRank = (profile?.rank_score ?? 0) + 10;
        const b = bookings.find(x => x.id === bookingId);
        const sessionRate = b?.sessions_per_month ? (b.monthly_total||0)/b.sessions_per_month : (profile?.hourly_rate||0);
        const fee = Math.round(sessionRate * PLATFORM_FEE_RATE);
        const newWallet = (profile?.wallet_balance??0) - fee;

        const { error: pErr } = await supabase.from("tutor_profiles")
    .update({ total_jobs_completed: newJobs, rank_score: newRank }) // Removed wallet_balance update
    .eq("id", profile?.id);
  
  if (pErr) throw pErr;
  
  setProfile(prev => ({...prev, total_jobs_completed: newJobs, rank_score: newRank}));

        if (wasFirstSession && profile?.referred_by) {
          const { data: referrer } = await supabase.from("tutor_profiles").select("id, wallet_balance, user_id").eq("referral_code", profile.referred_by).maybeSingle();
          if (referrer) {
            await supabase.from("tutor_profiles").update({ wallet_balance: (referrer.wallet_balance??0)+REFERRAL_BONUS_ETB }).eq("id", referrer.id);
            await supabase.from("notifications").insert([{
              user_id: referrer.user_id,
              type: "referral_bonus",
              title: "Referral bonus! 🎁",
              body: `A tutor you referred completed their first session — +${REFERRAL_BONUS_ETB} ETB wallet credit.`,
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

  // Logs one successful session against the contract. If it was the last one owed,
  // the whole contract is automatically closed out via handleBookingAction.
  const handleFinishSession = async (bookingId) => {
  setActionError("");
  const b = bookings.find(x => x.id === bookingId);
  
  // 1. Calculate the fee for THIS single session
  const sessionRate = b?.sessions_per_month 
    ? (b.monthly_total || 0) / b.sessions_per_month 
    : (profile?.hourly_rate || 0);
  const fee = Math.round(sessionRate * PLATFORM_FEE_RATE);

  // 2. Check if they have enough balance before finishing
  if ((profile?.wallet_balance ?? 0) < fee) {
    setActionError(`Insufficient wallet balance. You need at least ${fee} ETB to log this session. Please top up.`);
    return;
  }

  const newCount = (b?.sessions_completed || 0) + 1;
  const newWallet = (profile?.wallet_balance ?? 0) - fee;

  try {
    // 3. Update the booking session count
    let { error: err } = await supabase.from("bookings")
      .update({ session_start_time: null, session_accepted: false, sessions_completed: newCount })
      .eq("id", bookingId);
    
    // Fallback if column doesn't exist yet
    if (err?.message?.includes("sessions_completed")) {
      const retry = await supabase.from("bookings")
        .update({ session_start_time: null, session_accepted: false })
        .eq("id", bookingId);
      err = retry.error;
    }
    if (err) throw err;

    // 4. Deduct the fee from the tutor's wallet
    const { error: pErr } = await supabase.from("tutor_profiles")
      .update({ wallet_balance: newWallet })
      .eq("id", profile?.id);
    if (pErr) throw pErr;

    // 5. Update local state
    setProfile(prev => ({ ...prev, wallet_balance: newWallet }));
    setBookings(prev => prev.map(x => x.id === bookingId
      ? { ...x, session_start_time: null, session_accepted: false, sessions_completed: newCount }
      : x));

    // 6. Check if contract is fully complete
    const reachedTotal = b?.total_sessions && newCount >= b.total_sessions;
    if (reachedTotal) await handleBookingAction(bookingId, "completed");
    
  } catch (err) {
    console.error(err);
    setActionError("Couldn't save that session. Please try again.");
  }
};

  // Voids the current session attempt without counting it — use when a session
  // didn't happen (no-show, connection issue, etc). The contract stays active.
  const handleCancelSession = async (bookingId) => {
    setActionError("");
    try {
      const { error: err } = await supabase.from("bookings")
        .update({ session_start_time: null, session_accepted: false })
        .eq("id", bookingId);
      if (err) throw err;
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, session_start_time: null, session_accepted: false } : b));
    } catch (err) {
      console.error(err);
      setActionError("Couldn't cancel that session. Please try again.");
    }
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
    <main style={{ minHeight:"100vh",background:"#0A2A20",paddingBottom:80,position:"relative",overflow:"hidden" }}>
      <style>{`
        html,body{background:#06231a;}
        @keyframes float1{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-18px) rotate(5deg)}}
        @keyframes twinkle{0%,100%{opacity:0.15}50%{opacity:0.5}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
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

      {/* Floating bg — fixed to viewport so color follows scroll */}
      <div style={{ position:"fixed",width:220,height:220,borderRadius:"50%",background:"#10b981",top:-60,left:-60,filter:"blur(60px)",opacity:0.18,pointerEvents:"none" }}/>
      <div style={{ position:"fixed",width:170,height:170,borderRadius:"50%",background:"#C9A25A",top:"20%",right:-70,filter:"blur(60px)",opacity:0.16,pointerEvents:"none" }}/>
      <div style={{ position:"fixed",width:240,height:240,borderRadius:"50%",background:"#10b981",bottom:-80,left:40,filter:"blur(60px)",opacity:0.18,pointerEvents:"none" }}/>
      <div style={{ position:"fixed",width:180,height:180,borderRadius:"50%",background:"#0f5132",top:"55%",left:"10%",filter:"blur(60px)",opacity:0.15,pointerEvents:"none" }}/>
      <div style={{ position:"fixed",top:"5%",left:"3%",animation:"float1 5s ease-in-out infinite",opacity:0.1,pointerEvents:"none",filter:"blur(1px)" }}>
        <svg width="36" height="44" viewBox="0 0 36 44" fill="none"><rect x="4" y="2" width="28" height="40" rx="4" fill="#064E3B"/><rect x="4" y="2" width="6" height="40" rx="2" fill="#043D2E"/><line x1="12" y1="12" x2="28" y2="12" stroke="#F5ECD7" strokeWidth="1.5"/><line x1="12" y1="18" x2="28" y2="18" stroke="#F5ECD7" strokeWidth="1.5"/><line x1="12" y1="24" x2="22" y2="24" stroke="#F5ECD7" strokeWidth="1.5"/></svg>
      </div>
      {["6%,60%","92%,45%","50%,3%","88%,75%"].map((pos,i)=>(
        <div key={i} style={{ position:"fixed",top:pos.split(",")[1],left:pos.split(",")[0],animation:`twinkle ${2+i*0.5}s ease-in-out infinite ${i*0.4}s`,fontSize:i%2===0?14:10,color:i%3===0?"#D97706":"#064E3B",opacity:0.3,pointerEvents:"none" }}>★</div>
      ))}
      {showTopUp && (
  <TopUpModal
    tutorId={profile?.id}
    onClose={() => setShowTopUp(false)}
    onSubmitted={(newRequest) => { setShowTopUp(false); setPendingTopUp(newRequest); setTopUpSubmittedToast(true); setTimeout(()=>setTopUpSubmittedToast(false), 3000); }}
  />
)}

{showEarningsModal && (
  <div style={{ position:"fixed",inset:0,background:"rgba(4,20,15,0.65)",backdropFilter:"blur(6px)",zIndex:350,display:"flex",alignItems:"center",justifyContent:"center",padding:16 }}>
    <div style={{ background:"linear-gradient(160deg, #0a3d2c 0%, #06231a 100%)",borderRadius:28,width:"100%",maxWidth:480,maxHeight:"88vh",boxShadow:"0 30px 80px rgba(0,0,0,0.5)",position:"relative",overflow:"hidden" }}>
      <div style={{ position:"absolute",width:220,height:220,borderRadius:"50%",background:"#10b981",top:-60,left:-60,filter:"blur(60px)",opacity:0.25,pointerEvents:"none" }}/>
      <div style={{ position:"absolute",width:170,height:170,borderRadius:"50%",background:"#C9A25A",bottom:-60,right:-60,filter:"blur(60px)",opacity:0.2,pointerEvents:"none" }}/>
      <div style={{ position:"relative",padding:24,maxHeight:"88vh",overflowY:"auto" }}>

        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20 }}>
          <div>
            <p style={{ fontSize:18,fontWeight:800,color:"#fff",margin:"0 0 2px" }}>Income Statement</p>
            <p style={{ fontSize:12,color:"rgba(255,255,255,0.6)",margin:0 }}>Detailed stream performance tracking for this month</p>
          </div>
          <button onClick={() => setShowEarningsModal(false)} 
            style={{ background:"rgba(255,255,255,0.15)",border:"none",borderRadius:"50%",width:32,height:32,fontSize:14,cursor:"pointer",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700 }}>✕</button>
        </div>

        <div style={{ background:"linear-gradient(135deg, #F5ECD7 0%, #EADFC3 100%)",borderRadius:18,padding:16,marginBottom:20,display:"flex",justifyContent:"space-between",alignItems:"center",boxShadow:"0 10px 25px rgba(0,0,0,0.15)" }}>
          <div>
            <span style={{ fontSize:11,color:"rgba(6,78,59,0.65)",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Total Consolidated Income</span>
            <p style={{ fontSize:26,fontWeight:800,color:"#064E3B",margin:"4px 0 0" }}>{earningsThisMonth.toLocaleString()} <span style={{ fontSize:14,fontWeight:400 }}>ETB</span></p>
          </div>
          <div style={{ background:"rgba(6,78,59,0.1)",borderRadius:12,padding:"8px 14px",textAlign:"right" }}>
            <span style={{ fontSize:11,color:"rgba(6,78,59,0.65)",display:"block" }}>Active Clients</span>
            <span style={{ fontSize:16,fontWeight:700,color:"#064E3B" }}>{earningsBreakdown.length} families</span>
          </div>
        </div>

        <p style={{ fontSize:12,fontWeight:700,color:"rgba(255,255,255,0.75)",textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 12px" }}>Breakdown By Client</p>

        <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
          {earningsBreakdown.length === 0 ? (
            <div style={{ textAlign:"center",padding:"30px 0",color:"rgba(255,255,255,0.5)",fontSize:13 }}>
              No sessions logged yet this month. Earnings will generate automatically here once a session is completed.
            </div>
          ) : (
            earningsBreakdown.map((item) => (
              <div key={item.id} style={{ display:"flex",alignItems:"center",justifyContent:"space-between",padding:14,borderRadius:16,background:"rgba(255,255,255,0.92)" }}>
                <div style={{ display:"flex",alignItems:"center",gap:12 }}>
                  <div style={{ width:40,height:40,borderRadius:12,background:"#ECFDF5",color:"#064E3B",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,fontWeight:700 }}>
                    {item.name.charAt(0)}
                  </div>
                  <div>
                    <p style={{ fontSize:14,fontWeight:700,color:"#111827",margin:"0 0 2px" }}>{item.name}</p>
                    <p style={{ fontSize:12,color:"#6B7280",margin:0 }}>{item.subject} · {item.grade} · {item.sessions} session{item.sessions > 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div style={{ textAlign:"right", display:"flex", flexDirection:"column", alignItems:"flex-end", gap:6 }}>
                  <div>
                    <p style={{ fontSize:15,fontWeight:800,color:"#064E3B",margin:0 }}>+{item.amount.toLocaleString()} ETB</p>
                    <span style={{ fontSize:10,color:"#9CA3AF",display:"block",marginBottom:4 }}>{item.rate} ETB / session</span>
                  </div>
                  <button onClick={() => { setReceiptData(item); setShowEarningsModal(false); }} 
                    style={{ background:"#ECFDF5",color:"#059669",border:"1px solid #A7F3D0",borderRadius:8,padding:"4px 10px",fontSize:11,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",gap:4 }}>
                    🧾 Receipt
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <p style={{ fontSize:11,color:"rgba(255,255,255,0.5)",textAlign:"center",lineHeight:1.4,margin:"24px 10px 0" }}>
          🔒 This report tracks directly hand-delivered or bank-transferred funds settled per private tuition consensus. Platform ledger processing fees are separately managed within your core system portfolio balance profile wallet.
        </p>

      </div>
    </div>
  </div>
)}

{receiptData && (
  <div style={{ position:"fixed",inset:0,background:"rgba(4,61,46,0.6)",backdropFilter:"blur(8px)",zIndex:400,display:"flex",alignItems:"center",justifyContent:"center",padding:20 }}>
    
    {/* Clean embedded print engine style rules */}
    <style>{`
      @media print {
        body * { visibility: hidden; }
        #printable-receipt, #printable-receipt * { visibility: visible; }
        #printable-receipt { position: absolute; left: 0; top: 0; width: 100%; padding: 20px; box-sizing: border-box; }
        .no-print { display: none !important; }
      }
    `}</style>
    
    <div style={{ background:"#fff",borderRadius:16,width:"100%",maxWidth:400,maxHeight:"90vh",overflowY:"auto",boxShadow:"0 20px 40px rgba(0,0,0,0.2)",position:"relative" }}>
      
      {/* Printable Area Container */}
      <div id="printable-receipt" style={{ background:"#fff",padding:30,borderRadius:16 }}>
        
        {/* Invoice Layout Header */}
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",borderBottom:"2px dashed #E5E7EB",paddingBottom:20,marginBottom:20 }}>
          <div>
            <h2 style={{ fontSize:22,fontWeight:900,color:"#064E3B",margin:"0 0 4px",letterSpacing:-0.5 }}>INVOICE</h2>
            <p style={{ fontSize:12,color:"#6B7280",margin:0 }}>Receipt No. #{Math.floor(Math.random() * 90000) + 10000}</p>
          </div>
          <div style={{ textAlign:"right" }}>
            <p style={{ fontSize:14,fontWeight:800,color:"#111827",margin:0 }}>{profile?.full_name}</p>
            <p style={{ fontSize:12,color:"#6B7280",margin:0 }}>የኔTutor</p>
            <p style={{ fontSize:11,color:"#9CA3AF",margin:"2px 0 0" }}>{new Date().toLocaleDateString('en-GB')}</p>
          </div>
        </div>

        {/* Billed Client Data Segment */}
        <div style={{ marginBottom:24 }}>
          <p style={{ fontSize:11,color:"#9CA3AF",textTransform:"uppercase",fontWeight:700,letterSpacing:0.5,margin:"0 0 4px" }}>Billed To</p>
          <p style={{ fontSize:16,fontWeight:800,color:"#111827",margin:"0 0 2px" }}>{receiptData.name}</p>
          <p style={{ fontSize:13,color:"#4B5563",margin:0 }}>Subject: {receiptData.subject} ({receiptData.grade})</p>
        </div>

        {/* Breakdown Summary Data Grid Table */}
        <table style={{ width:"100%",borderCollapse:"collapse",marginBottom:24 }}>
          <thead>
            <tr style={{ borderBottom:"1px solid #E5E7EB" }}>
              <th style={{ textAlign:"left",paddingBottom:8,fontSize:11,color:"#6B7280",fontWeight:600,textTransform:"uppercase" }}>Description</th>
              <th style={{ textAlign:"center",paddingBottom:8,fontSize:11,color:"#6B7280",fontWeight:600,textTransform:"uppercase" }}>Qty</th>
              <th style={{ textAlign:"right",paddingBottom:8,fontSize:11,color:"#6B7280",fontWeight:600,textTransform:"uppercase" }}>Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ paddingTop:12,fontSize:14,color:"#374151",fontWeight:500 }}>Tutoring Sessions<br/><span style={{ fontSize:11,color:"#9CA3AF" }}>@ {receiptData.rate} ETB/session</span></td>
              <td style={{ paddingTop:12,fontSize:14,color:"#374151",textAlign:"center",fontWeight:600 }}>{receiptData.sessions}</td>
              <td style={{ paddingTop:12,fontSize:15,color:"#111827",textAlign:"right",fontWeight:700 }}>{receiptData.amount.toLocaleString()} ETB</td>
            </tr>
          </tbody>
        </table>

        {/* Grand Total Value Panel Badge */}
        <div style={{ background:"#F9FAFB",borderRadius:12,padding:16,display:"flex",justifyContent:"space-between",alignItems:"center" }}>
          <span style={{ fontSize:14,color:"#4B5563",fontWeight:600 }}>Amount Due</span>
          <span style={{ fontSize:22,fontWeight:900,color:"#064E3B" }}>{receiptData.amount.toLocaleString()} ETB</span>
        </div>

        <p style={{ fontSize:11,color:"#9CA3AF",textAlign:"center",marginTop:24,fontStyle:"italic" }}>Thank you for your business!</p>
      </div>

      {/* Control Actions Panel Strip (Hidden Automatically on Print) */}
      <div className="no-print" style={{ display:"flex",gap:12,padding:"0 20px 20px" }}>
        <button onClick={() => { setReceiptData(null); setShowEarningsModal(true); }} 
          style={{ flex:1,background:"#F3F4F6",color:"#4B5563",border:"none",borderRadius:10,padding:"12px",fontSize:14,fontWeight:700,cursor:"pointer" }}>
          Back
        </button>
        <button onClick={() => window.print()} 
          style={{ flex:2,background:"#064E3B",color:"#fff",border:"none",borderRadius:10,padding:"12px",fontSize:14,fontWeight:700,cursor:"pointer",boxShadow:"0 4px 12px rgba(6,78,59,0.2)" }}>
          🖨️ Save as PDF
        </button>
      </div>

    </div>
  </div>
)}
{topUpSubmittedToast && (
  <div style={{ position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:"#064E3B",color:"#fff",borderRadius:30,padding:"12px 24px",fontSize:14,fontWeight:600,zIndex:400,animation:"slideDown 0.3s ease",whiteSpace:"nowrap" }}>
    ✅ Request submitted — we'll review it shortly.
  </div>
)}
      {/* Header */}
      <div style={{ background:"transparent",padding:"24px 20px 70px",position:"relative" }}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center" }}>
          <p style={{ color:"#F5F3EE",fontSize:17,fontWeight:800,letterSpacing:0.3,margin:0 }}>የኔTutor</p>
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
        

        {/* Edit modal - Moved outside the animated container to fix the scrolling issue */}
        {editing && (
          <div style={{ position:"fixed",inset:0,background:"rgba(2,10,8,0.82)",backdropFilter:"blur(10px)",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center",padding:16 }}>
            <div style={{ background:"linear-gradient(160deg, #124b37 0%, #0a2e22 100%)",borderRadius:28,width:"100%",maxWidth:480,maxHeight:"88vh",boxShadow:"0 30px 90px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.12)",position:"relative",overflow:"hidden" }}>
              <div style={{ position:"absolute",width:220,height:220,borderRadius:"50%",background:"#10b981",top:-60,left:-60,filter:"blur(60px)",opacity:0.25,pointerEvents:"none" }}/>
              <div style={{ position:"absolute",width:170,height:170,borderRadius:"50%",background:"#C9A25A",bottom:-60,right:-60,filter:"blur(60px)",opacity:0.2,pointerEvents:"none" }}/>
              <div style={{ position:"relative",padding:24,maxHeight:"88vh",overflowY:"auto" }}>
                <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20 }}>
                  <p style={{ fontSize:18,fontWeight:700,color:"#fff",margin:0 }}>Edit Profile</p>
                  <button onClick={()=>setEditing(false)} style={{ background:"rgba(255,255,255,0.15)",border:"none",borderRadius:"50%",width:32,height:32,fontSize:16,cursor:"pointer",color:"#fff" }}>✕</button>
                </div>
                {error && <div style={{ background:"rgba(239,68,68,0.2)",border:"1px solid rgba(252,165,165,0.4)",borderRadius:10,padding:"10px 14px",marginBottom:14,color:"#FCA5A5",fontSize:13 }}>{error}</div>}

                <div style={{ background:"rgba(255,255,255,0.12)",backdropFilter:"blur(16px)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:18,padding:16,marginBottom:14 }}>
                  {[
                    { label:"Full Name",val:editName,set:setEditName,type:"text" },
                    { label:"Phone Number",val:editPhone,set:(v)=>setEditPhone(v.replace(/[^0-9]/g,"")),type:"tel",maxLength:10 },
                  ].map(f=>(
                    <div key={f.label}>
                      <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:"0 0 6px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>{f.label}</p>
                      <input type={f.type} value={f.val} onChange={e=>f.set(e.target.value)} maxLength={f.maxLength}
                        style={{ width:"100%",border:"1px solid rgba(255,255,255,0.3)",borderRadius:10,padding:"11px 14px",color:"#064E3B",fontSize:14,outline:"none",boxSizing:"border-box",marginBottom:12,background:"rgba(255,255,255,0.92)",fontWeight:600 }}/>
                    </div>
                  ))}
                  <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:"0 0 6px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Hourly Rate (ETB)</p>
                  <input type="number" value={editRate} onChange={e=>{if(e.target.value>=0)setEditRate(e.target.value);}} onKeyDown={e=>{if(["-","e","+"].includes(e.key))e.preventDefault();}} min="0"
                    style={{ width:"100%",border:"1px solid rgba(255,255,255,0.3)",borderRadius:10,padding:"11px 14px",color:"#064E3B",fontSize:14,outline:"none",boxSizing:"border-box",background:"rgba(255,255,255,0.92)",fontWeight:600 }}/>
                </div>

                <div style={{ background:"rgba(255,255,255,0.12)",backdropFilter:"blur(16px)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:18,padding:16,marginBottom:14 }}>
                  <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:"0 0 6px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Bio</p>
                  <textarea value={editBio} onChange={e=>setEditBio(e.target.value)} rows={4}
                    style={{ width:"100%",border:"1px solid rgba(255,255,255,0.3)",borderRadius:10,padding:"11px 14px",color:"#064E3B",fontSize:14,outline:"none",resize:"none",boxSizing:"border-box",marginBottom:6,background:"rgba(255,255,255,0.92)",fontWeight:500 }}/>
                  <p style={{ fontSize:11,color:"rgba(255,255,255,0.55)",margin:0 }}>{editBio.length} characters (minimum 50)</p>
                </div>

                <div style={{ background:"rgba(255,255,255,0.12)",backdropFilter:"blur(16px)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:18,padding:16,marginBottom:14 }}>
                  <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:"0 0 8px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Subjects</p>
                  <div style={{ display:"flex",flexWrap:"wrap",gap:8,marginBottom:14 }}>
                    {SUBJECTS.map(s=><button key={s} onClick={()=>toggleEditSubject(s)} style={{ padding:"8px 14px",borderRadius:20,border:`1.5px solid ${editSubjects.includes(s)?"#C9A25A":"rgba(255,255,255,0.3)"}`,background:editSubjects.includes(s)?"#C9A25A":"rgba(255,255,255,0.1)",color:"#fff",fontSize:13,cursor:"pointer",fontWeight:600 }}>{s}</button>)}
                  </div>
                  <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:"0 0 8px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Grade Levels</p>
                  <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
                    {GRADES.map(g=><button key={g} onClick={()=>toggleEditGrade(g)} style={{ padding:"8px 14px",borderRadius:20,border:`1.5px solid ${editGrades.includes(g)?"#C9A25A":"rgba(255,255,255,0.3)"}`,background:editGrades.includes(g)?"#C9A25A":"rgba(255,255,255,0.1)",color:"#fff",fontSize:13,cursor:"pointer",fontWeight:600 }}>{g}</button>)}
                  </div>
                </div>

                <button onClick={handleSaveAll} style={{ width:"100%",background:"#C9A25A",color:"#fff",border:"none",borderRadius:14,padding:"15px",fontSize:16,fontWeight:700,cursor:"pointer",boxShadow:"0 4px 14px rgba(217,119,6,0.4)" }}>Save All Changes</button>
              </div>
            </div>
          </div>
        )}

        {/* ── PROFILE TAB ───────────────────────────────────────────────── */}
        {activeTab === "profile" && (
          <div className="fade-up">
            <p style={{ color:"rgba(255,255,255,0.6)",fontSize:13,margin:"0 0 14px" }}>Manage your profile, see what's happening with your bookings, and track your earnings.</p>

            {[1,2,3].map(()=>null)}
            <div style={{ position:"fixed",width:220,height:220,borderRadius:"50%",background:"#10b981",top:-60,left:-60,filter:"blur(60px)",opacity:0.22,pointerEvents:"none" }}/>
            <div style={{ position:"fixed",width:170,height:170,borderRadius:"50%",background:"#C9A25A",top:130,right:-70,filter:"blur(60px)",opacity:0.22,pointerEvents:"none" }}/>

            <div style={{ background:"#123329",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,padding:20,marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.25)" }}>
              {error && <div style={{ background:"rgba(239,68,68,0.2)",border:"1px solid rgba(252,165,165,0.5)",borderRadius:10,padding:"10px 14px",marginBottom:14,color:"#fff",fontSize:13 }}>{error}</div>}
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16 }}>
                <div style={{ display:"flex",alignItems:"center",gap:12 }}>
                  <div style={{ width:56,height:56,borderRadius:"50%",background:"rgba(255,255,255,0.25)",backdropFilter:"blur(10px)",border:"1px solid rgba(255,255,255,0.4)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,fontWeight:700,color:"#fff",flexShrink:0 }}>
                    {user?.full_name?.charAt(0)}
                  </div>
                  <div>
                    <p style={{ fontWeight:700,fontSize:17,color:"#fff",margin:"0 0 2px" }}>{user?.full_name}</p>
                    <p style={{ fontSize:12,color:"rgba(255,255,255,0.85)",margin:0 }}>{user?.phone_number}</p>
                    {profile?.sub_city && <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:"3px 0 0" }}>📍 {profile.sub_city} · Zone {profile.zone}</p>}
                  </div>
                </div>
                <div style={{ display:"flex",flexDirection:"column",alignItems:"flex-end",gap:6 }}>
                  {avgRating && (
                    <span style={{ display:"flex",alignItems:"center",gap:5,padding:"5px 12px",borderRadius:20,fontSize:11,fontWeight:700,background:"rgba(255,255,255,0.2)",backdropFilter:"blur(10px)",border:"1px solid rgba(255,255,255,0.35)",color:"#FCD34D" }}>★ {avgRating}</span>
                  )}
                  {profile?.verified && (
                    <span style={{ display:"flex",alignItems:"center",gap:5,padding:"5px 12px",borderRadius:20,fontSize:11,fontWeight:700,background:"rgba(255,255,255,0.2)",backdropFilter:"blur(10px)",border:"1px solid rgba(255,255,255,0.35)",color:"#6EE7B7" }}>🛡 Verified</span>
                  )}
                  <button onClick={startEditing} style={{ padding:"5px 10px",fontSize:11,fontWeight:500,background:"none",border:"none",color:"rgba(255,255,255,0.65)",textDecoration:"underline",cursor:"pointer" }}>✏ Edit</button>
                </div>
              </div>

              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,padding:"14px 0",borderTop:"1px solid rgba(255,255,255,0.2)",borderBottom:"1px solid rgba(255,255,255,0.2)",textAlign:"center" }}>
                <div><p style={{ fontSize:19,fontWeight:700,color:"#fff",margin:0 }}>{profile?.total_jobs_completed??0}</p><p style={{ fontSize:10,color:"rgba(255,255,255,0.8)",margin:"3px 0 0" }}>Sessions</p></div>
                <div><p style={{ fontSize:19,fontWeight:700,color:"#fff",margin:0 }}>{profile?.rank_score??0}</p><p style={{ fontSize:10,color:"rgba(255,255,255,0.8)",margin:"3px 0 0" }}>Rank</p></div>
                <div><p style={{ fontSize:19,fontWeight:700,color:"#fff",margin:0 }}>{profile?.hourly_rate}</p><p style={{ fontSize:10,color:"rgba(255,255,255,0.8)",margin:"3px 0 0" }}>ETB/hr</p></div>
              </div>
            </div>

            {nextSession && (
              <div style={{ background:"#123329",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,padding:18,marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.25)",display:"flex",justifyContent:"space-between",alignItems:"center" }}>
                <div>
                  <p style={{ fontSize:10,textTransform:"uppercase",letterSpacing:0.6,color:"rgba(255,255,255,0.75)",fontWeight:600,margin:"0 0 4px" }}>Next session</p>
                  <p style={{ fontSize:14,fontWeight:700,color:"#fff",margin:0 }}>{nextSession.students?.users?.full_name || "Student"}</p>
                  <p style={{ fontSize:12,color:"rgba(255,255,255,0.85)",margin:"2px 0 0" }}>{new Date(nextSession.date_time).toLocaleString("en-US",{ weekday:"short", month:"short", day:"numeric", hour:"2-digit", minute:"2-digit" })}</p>
                </div>
                <span style={{ fontSize:22 }}>📅</span>
              </div>
            )}

            <div onClick={() => !pendingTopUp && setShowTopUp(true)}
              style={{ background:"linear-gradient(135deg, #F5ECD7 0%, #EADFC3 100%)",borderRadius:22,padding:22,marginBottom:14,cursor:pendingTopUp?"default":"pointer",boxShadow:"0 10px 25px rgba(0,0,0,0.15)",border:"1px solid rgba(255,255,255,0.5)" }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10 }}>
                <p style={{ fontSize:15,fontWeight:700,color:"#064E3B",margin:0 }}>💳 Wallet Balance</p>
                {pendingTopUp ? (
                  <span style={{ fontSize:11,color:"#F5ECD7",background:"#064E3B",padding:"4px 10px",borderRadius:20,fontWeight:700 }}>⏳ Pending</span>
                ) : (
                  <span style={{ fontSize:11,color:"#F5ECD7",background:"#064E3B",padding:"4px 10px",borderRadius:20,fontWeight:700 }}>Top Up ➔</span>
                )}
              </div>
              <p style={{ fontSize:26,fontWeight:800,color:"#064E3B",margin:0 }}>{(profile?.wallet_balance??0).toLocaleString()} <span style={{ fontSize:14,fontWeight:400 }}>ETB</span></p>
              {pendingTopUp && <p style={{ fontSize:11,color:"rgba(6,78,59,0.6)",margin:"6px 0 0" }}>{pendingTopUp.amount.toLocaleString()} ETB awaiting review</p>}
            </div>

            <div style={{ background:"#123329",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,padding:18,marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.25)" }}>
              <p style={{ fontSize:10,textTransform:"uppercase",letterSpacing:0.6,color:"rgba(255,255,255,0.75)",fontWeight:600,margin:"0 0 6px" }}>About</p>
              <p style={{ fontSize:13,color:"rgba(255,255,255,0.95)",margin:0,lineHeight:1.6 }}>{profile?.bio}</p>
              <div style={{ display:"flex",flexWrap:"wrap",gap:8,marginTop:14 }}>
                {profile?.subjects?.map(s=>(<span key={s} style={{ padding:"6px 13px",borderRadius:20,fontSize:11,fontWeight:600,background:"rgba(255,255,255,0.16)",backdropFilter:"blur(8px)",border:"1px solid rgba(255,255,255,0.3)",color:"#F5ECD7" }}>#{s}</span>))}
                {profile?.grade_levels?.map(g=>(<span key={g} style={{ padding:"6px 13px",borderRadius:20,fontSize:11,fontWeight:600,background:"rgba(255,255,255,0.16)",backdropFilter:"blur(8px)",border:"1px solid rgba(255,255,255,0.3)",color:"#F5ECD7" }}>#{g}</span>))}
              </div>
            </div>

            <div className="fade-up-2" style={{ background:"#123329",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,padding:18,marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.25)",display:"flex",alignItems:"center",gap:14 }}>
              <div style={{ fontSize:28 }}>🎁</div>
              <div style={{ flex:1 }}>
                <p style={{ fontSize:13,fontWeight:700,color:"#FCD34D",margin:"0 0 3px" }}>Your Referral Code</p>
                <p style={{ fontSize:12,color:"rgba(255,255,255,0.8)",margin:0,lineHeight:1.5 }}>Share it — new tutors get +5 rank points, and you earn +25 when they complete their first session.</p>
                {profile?.referral_code && <p style={{ fontSize:18,fontWeight:700,color:"#fff",letterSpacing:1,margin:"8px 0 0",fontFamily:"monospace" }}>{profile.referral_code}</p>}
              </div>
              {profile?.referral_code ? (
                <button onClick={() => { navigator.clipboard.writeText(profile.referral_code); alert("Referral code copied!"); }}
                  style={{ background:"rgba(255,255,255,0.2)",color:"#fff",border:"1px solid rgba(255,255,255,0.35)",borderRadius:10,padding:"8px 14px",fontSize:12,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap",backdropFilter:"blur(10px)" }}>
                  Copy
                </button>
              ) : (
                <button onClick={handleGenerateReferralCode}
                  style={{ background:"#C9A25A",color:"#fff",border:"none",borderRadius:10,padding:"8px 14px",fontSize:12,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap",boxShadow:"0 4px 14px rgba(217,119,6,0.5)" }}>
                  Generate
                </button>
              )}
            </div>

            {!profile?.verified && (
              <div className="fade-up-2" style={{ background:"rgba(255,255,255,0.20)",backdropFilter:"blur(24px) saturate(160%)",WebkitBackdropFilter:"blur(24px) saturate(160%)",
                border:"1px solid rgba(255,255,255,0.3)",
                borderRadius:22, padding:18, marginBottom:14, boxShadow:"0 2px 12px rgba(0,0,0,0.25)", display:"flex", alignItems:"center", gap:14 }}>
                <div style={{ fontSize:28 }}>🛡️</div>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:14, fontWeight:700, color:profile?.verification_requested?"#6EE7B7":"#FCD34D", margin:"0 0 3px" }}>
                    {profile?.verification_requested ? "Verification pending" : "Get verified"}
                  </p>
                  <p style={{ fontSize:12, color:"rgba(255,255,255,0.8)", margin:0, lineHeight:1.5 }}>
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

            <div className="fade-up-2" style={{ background:"#123329",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,padding:20,marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.25)" }}>
              <p style={{ fontSize:15,fontWeight:700,color:"#fff",margin:"0 0 14px" }}>Recent Activity</p>
              {recentActivity.length===0
                ? <p style={{ color:"rgba(255,255,255,0.6)",fontSize:13,textAlign:"center",padding:"16px 0" }}>No recent activity yet.</p>
                : recentActivity.map((a,i)=>(
                  <div key={i} style={{ display:"flex",gap:10,alignItems:"flex-start",padding:"8px 0",borderBottom:i<recentActivity.length-1?"1px solid rgba(255,255,255,0.15)":"none" }}>
                    <span style={{ fontSize:16 }}>{a.icon}</span>
                    <div>
                      <p style={{ fontSize:13,color:"rgba(255,255,255,0.9)",margin:0 }}>{a.text}</p>
                      <p style={{ fontSize:11,color:"rgba(255,255,255,0.5)",margin:"2px 0 0" }}>{new Date(a.date).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))
              }
            </div>

            <div className="fade-up-2" onClick={() => setShowEarningsModal(true)}
              style={{ background:"linear-gradient(135deg, #F5ECD7 0%, #EADFC3 100%)",borderRadius:22,padding:22,marginBottom:16,cursor:"pointer",boxShadow:"0 10px 25px rgba(0,0,0,0.15)",position:"relative",transition:"transform 0.2s ease",border:"1px solid rgba(255,255,255,0.5)" }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16 }}>
                <p style={{ fontSize:15,fontWeight:700,color:"#064E3B",margin:0 }}>✨ This Month's Income</p>
                <span style={{ fontSize:11,color:"#F5ECD7",background:"#064E3B",padding:"4px 10px",borderRadius:20,fontWeight:700 }}>View Statement ➔</span>
              </div>
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,textAlign:"center" }}>
                <div style={{ borderRight:"1px solid rgba(6,78,59,0.15)" }}>
                  <p style={{ fontSize:24,fontWeight:800,color:"#064E3B",margin:0 }}>{sessionsThisMonth}</p>
                  <p style={{ fontSize:11,color:"rgba(6,78,59,0.6)",margin:"4px 0 0" }}>Delivered Sessions</p>
                </div>
                <div>
                  <p style={{ fontSize:24,fontWeight:800,color:"#B45309",margin:0 }}>{earningsThisMonth.toLocaleString()} <span style={{ fontSize:13 }}>ETB</span></p>
                  <p style={{ fontSize:11,color:"rgba(6,78,59,0.6)",margin:"4px 0 0" }}>Gross Cash Collected</p>
                </div>
              </div>
            </div>

            {demandSubjects.length > 0 && (
              <div className="fade-up-2" style={{ background:"#123329",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,padding:20,marginBottom:16,boxShadow:"0 2px 12px rgba(0,0,0,0.25)" }}>
                <p style={{ fontSize:15,fontWeight:700,color:"#F5ECD7",margin:"0 0 6px" }}>📈 In Demand Right Now</p>
                <p style={{ fontSize:12,color:"#888",margin:"0 0 12px" }}>Consider adding these subjects to your profile.</p>
                <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
                  {demandSubjects.map(d=>(
                    <span key={d.subject} style={{ background:"#FEF9C3",color:"#854D0E",borderRadius:20,padding:"6px 14px",fontSize:12,fontWeight:500,border:"1px solid #fef08a" }}>{d.subject} · {d.count}</span>
                  ))}
                </div>
              </div>
            )}

            <div className="fade-up-2" style={{ background:"#123329",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,padding:20,marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.25)" }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14 }}>
                <p style={{ fontSize:15,fontWeight:700,color:"#fff",margin:0 }}>Availability</p>
                {!editingAvailability && <button onClick={()=>{setAvailability(profile?.availability||{});setEditingAvailability(true);}} style={{ fontSize:12,color:"rgba(255,255,255,0.65)",background:"none",border:"none",cursor:"pointer" }}>✏️ Edit</button>}
              </div>
              {editingAvailability ? (
                <div>
                  {DAYS.map(day=>(
                    <div key={day} style={{ marginBottom:10 }}>
                      <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:4 }}>
                        <input type="checkbox" checked={!!availability[day]} onChange={()=>toggleDay(day)} style={{ width:16,height:16,accentColor:"#C9A25A" }}/>
                        <span style={{ color:"#fff",fontSize:14,fontWeight:500 }}>{day}</span>
                      </div>
                      {availability[day] && (
                        <div style={{ display:"flex",gap:12,marginLeft:26 }}>
                          {["from","to"].map(k=>(
                            <div key={k}>
                              <p style={{ fontSize:11,color:"rgba(255,255,255,0.6)",margin:"0 0 4px",textTransform:"capitalize" }}>{k}</p>
                              <input type="time" value={availability[day][k]} onChange={e=>setAvailability(prev=>({...prev,[day]:{...prev[day],[k]:e.target.value}}))}
                                style={{ border:"1px solid rgba(255,255,255,0.3)",borderRadius:8,padding:"6px 10px",color:"#fff",fontSize:13,background:"rgba(255,255,255,0.1)" }}/>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  <div style={{ display:"flex",gap:8,marginTop:14 }}>
                    <button onClick={handleAvailabilityUpdate} style={{ flex:1,background:"#C9A25A",color:"#fff",border:"none",borderRadius:10,padding:"10px",fontSize:13,fontWeight:600,cursor:"pointer" }}>Save</button>
                    <button onClick={()=>setEditingAvailability(false)} style={{ flex:1,background:"none",border:"1px solid rgba(255,255,255,0.3)",borderRadius:10,padding:"10px",fontSize:13,cursor:"pointer",color:"rgba(255,255,255,0.8)" }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div>
                  {profile?.availability && Object.keys(profile.availability).filter(d=>profile.availability[d]).length > 0
                    ? Object.entries(profile.availability).filter(([_,v])=>v).map(([day,times])=>(
                      <div key={day} style={{ display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid rgba(255,255,255,0.15)" }}>
                        <p style={{ color:"#fff",fontSize:13,fontWeight:500,margin:0 }}>{day}</p>
                        <p style={{ color:"rgba(255,255,255,0.7)",fontSize:13,margin:0 }}>{times.from} — {times.to}</p>
                      </div>
                    ))
                    : <p style={{ color:"rgba(255,255,255,0.6)",fontSize:13,textAlign:"center",padding:"16px 0" }}>No availability set yet</p>
                  }
                </div>
              )}
            </div>

            <div className="fade-up-3" style={{ background:"linear-gradient(135deg, #F5ECD7 0%, #EADFC3 100%)",borderRadius:20,padding:20,marginBottom:16,border:"1px solid rgba(255,255,255,0.5)",boxShadow:"0 10px 25px rgba(0,0,0,0.15)" }}>
              <p style={{ fontSize:13,fontWeight:700,color:"#064E3B",margin:"0 0 14px" }}>የኔTutor at a Glance</p>
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,textAlign:"center" }}>
                <div><p style={{ fontSize:18,fontWeight:700,color:"#064E3B",margin:0 }}>{platformStats.activeTutors??"—"}</p><p style={{ fontSize:10,color:"rgba(6,78,59,0.65)",margin:"4px 0 0" }}>Active tutors</p></div>
                <div><p style={{ fontSize:18,fontWeight:700,color:"#064E3B",margin:0 }}>{platformStats.studentsThisMonth??"—"}</p><p style={{ fontSize:10,color:"rgba(6,78,59,0.65)",margin:"4px 0 0" }}>Students helped</p></div>
                <div><p style={{ fontSize:14,fontWeight:700,color:"#B45309",margin:0 }}>Soon</p><p style={{ fontSize:10,color:"rgba(6,78,59,0.65)",margin:"4px 0 0" }}>Avg. response time</p></div>
              </div>
            </div>

            <div className="fade-up-3" style={{ background:"#123329",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,padding:20,marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.25)" }}>
              <p style={{ fontSize:15,fontWeight:700,color:"#fff",margin:"0 0 14px" }}>Support</p>
              <a href="mailto:support@yenetutor.com" style={{ display:"block",color:"rgba(255,255,255,0.85)",fontSize:13,textDecoration:"none",padding:"8px 0",borderBottom:"1px solid rgba(255,255,255,0.15)" }}>Contact Support</a>
              <a href="/faq" style={{ display:"block",color:"rgba(255,255,255,0.85)",fontSize:13,textDecoration:"none",padding:"8px 0",borderBottom:"1px solid rgba(255,255,255,0.15)" }}>FAQs</a>
              <a href="/terms" style={{ display:"block",color:"rgba(255,255,255,0.85)",fontSize:13,textDecoration:"none",padding:"8px 0" }}>Terms of Service</a>
            </div>

            <button onClick={()=>{localStorage.clear();window.location.href="/login";}}
              style={{ width:"100%",background:"rgba(239,68,68,0.15)",color:"#FCA5A5",border:"1.5px solid rgba(252,165,165,0.35)",borderRadius:14,padding:"14px",fontSize:14,fontWeight:600,cursor:"pointer",marginBottom:16,backdropFilter:"blur(10px)" }}>
              Sign Out
            </button>
          </div>
        )}

        {/* ── BOOKINGS TAB ──────────────────────────────────────────────── */}
        {activeTab === "bookings" && (
          <div className="fade-up">
            {pendingCount > 0 && bookingsSubTab !== "upcoming" && (
              <div onClick={() => setBookingsSubTab("upcoming")}
                style={{ background:"#FFF8EC",border:"1.5px solid #F59E0B",borderRadius:14,padding:"12px 16px",marginBottom:16,display:"flex",alignItems:"center",gap:12,cursor:"pointer" }}>
                <div style={{ width:10,height:10,borderRadius:"50%",background:"#F59E0B",animation:"pulse 1.5s ease-in-out infinite",flexShrink:0 }}/>
                <p style={{ fontSize:13,color:"#B45309",fontWeight:600,margin:0 }}>
                  {pendingCount} new request{pendingCount>1?"s":""} waiting — tap to review
                </p>
              </div>
            )}

            {/* Low Wallet Warning Banner */}
            {(profile?.wallet_balance ?? 0) < 100 && activeBookings.length > 0 && (
              <div style={{ background:"rgba(239,68,68,0.15)",border:"1px solid rgba(252,165,165,0.4)",backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",borderRadius:16,padding:"14px 16px",marginBottom:14,display:"flex",alignItems:"center",gap:12 }}>
                <div style={{ fontSize:20 }}>⚠️</div>
                <div>
                  <p style={{ fontSize:14,color:"#FCA5A5",fontWeight:700,margin:"0 0 2px" }}>Low Wallet Balance</p>
                  <p style={{ fontSize:12,color:"rgba(255,255,255,0.75)",margin:0 }}>You have {(profile?.wallet_balance ?? 0).toLocaleString()} ETB. You may not be able to start your next session. Please top up soon.</p>
                </div>
                <button onClick={() => setShowTopUp(true)} style={{ marginLeft:"auto",background:"#EF4444",color:"#fff",border:"none",borderRadius:8,padding:"8px 12px",fontSize:12,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap" }}>
                  Top Up
                </button>
              </div>
            )}

            {/* Sub-tabs */}
            <div style={{ display:"flex",background:"rgba(255,255,255,0.15)",backdropFilter:"blur(20px) saturate(160%)",WebkitBackdropFilter:"blur(20px) saturate(160%)",border:"1px solid rgba(255,255,255,0.25)",borderRadius:16,padding:4,gap:4,marginBottom:14 }}>
              {[
                { id:"active", label:"Active", count:activeBookings.length },
                { id:"upcoming", label:"Upcoming", count:upcomingRequests.length },
                { id:"finished", label:"Finished", count:finishedBookings.length },
              ].map(t=>(
                <button key={t.id} onClick={()=>setBookingsSubTab(t.id)}
                  style={{ flex:1,padding:"9px 4px",borderRadius:12,border:bookingsSubTab===t.id?"1px solid rgba(217,119,6,0.5)":"1px solid transparent",background:bookingsSubTab===t.id?"rgba(217,119,6,0.28)":"transparent",color:bookingsSubTab===t.id?"#fff":"rgba(255,255,255,0.55)",fontSize:13,fontWeight:600,cursor:"pointer" }}>
                  {t.label}{t.count>0?` (${t.count})`:""}
                </button>
              ))}
            </div>

            {bookingsSubTab==="finished" && (
              <div style={{ display:"flex",gap:8,marginBottom:14 }}>
                {[{ id:"completed",label:"Completed" },{ id:"cancelled",label:"Cancelled" }].map(f=>(
                  <button key={f.id} onClick={()=>setFinishedFilter(f.id)}
                    style={{ flex:1,padding:"7px 4px",borderRadius:20,border:`1px solid ${finishedFilter===f.id?"rgba(217,119,6,0.5)":"rgba(255,255,255,0.25)"}`,background:finishedFilter===f.id?"rgba(217,119,6,0.28)":"rgba(255,255,255,0.1)",color:finishedFilter===f.id?"#fff":"rgba(255,255,255,0.6)",fontSize:12,fontWeight:600,cursor:"pointer",backdropFilter:"blur(10px)" }}>
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            <div style={{ background:"#123329",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,padding:20,boxShadow:"0 2px 12px rgba(0,0,0,0.25)" }}>
              {bookingsForSubTab.length === 0 ? (
                <p style={{ color:"rgba(255,255,255,0.6)",fontSize:13,textAlign:"center",padding:"20px 0" }}>
                  {bookingsSubTab==="active" && "No active sessions right now."}
                  {bookingsSubTab==="upcoming" && "No pending requests."}
                  {bookingsSubTab==="finished" && finishedFilter==="completed" && "No completed bookings yet."}
                  {bookingsSubTab==="finished" && finishedFilter==="cancelled" && "No cancelled bookings."}
                </p>
              ) : bookingsForSubTab.map(booking => {
                const isPending = booking.status === "pending";
                const isConfirmed = booking.status === "confirmed";
                const isFinished = booking.status === "completed" || booking.status === "cancelled";
                const studentName = booking.students?.users?.full_name || "Unknown Student";
                return (
                  <div key={booking.id}
                    style={{ border:`1px solid ${isPending?"rgba(245,158,11,0.5)":isConfirmed?"rgba(16,185,129,0.4)":"rgba(255,255,255,0.2)"}`,borderRadius:16,padding:14,marginBottom:12,background:isPending?"rgba(245,158,11,0.08)":isConfirmed?"rgba(16,185,129,0.08)":"rgba(255,255,255,0.06)",backdropFilter:"blur(10px)" }}>

                    {/* Name + status */}
                    <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8 }}>
                      <div>
                        <p style={{ fontWeight:700,fontSize:15,color:"#fff",margin:"0 0 2px" }}>{studentName}</p>
                        <p style={{ fontSize:12,color:"rgba(255,255,255,0.6)",margin:0 }}>{booking.subject} · {booking.session_type==="face_to_face"?"Face to Face":"Online"}</p>
                      </div>
                      <span style={{ fontSize:11,padding:"4px 10px",borderRadius:20,fontWeight:500,flexShrink:0,background:"rgba(255,255,255,0.15)",color:booking.status==="pending"?"#FCD34D":booking.status==="confirmed"?"#6EE7B7":booking.status==="completed"?"#6EE7B7":"#FCA5A5" }}>
                        {booking.status}
                      </span>
                    </div>

                    {!isPending && (
                      <p style={{ fontSize:12,color:"rgba(255,255,255,0.6)",margin:"0 0 10px" }}>
                        📅 {new Date(booking.date_time).toLocaleString("en-US",{ weekday:"short", month:"short", day:"numeric", hour:"2-digit", minute:"2-digit" })}
                      </p>
                    )}

                    {/* One-line plan summary instead of a whole block */}
                    {booking.sessions_per_month > 0 && (
                      <p style={{ fontSize:12,color:"rgba(255,255,255,0.7)",margin:"0 0 10px" }}>
                        {booking.sessions_per_month} sessions/mo{booking.duration_months>0?` · ${booking.duration_months} mo plan`:""}{booking.monthly_total?` · ${booking.monthly_total.toLocaleString()} ETB/mo`:""}
                      </p>
                    )}
                    {isPending && (
                      <p style={{ fontSize:12,color:"rgba(255,255,255,0.6)",margin:"0 0 10px" }}>Requested {new Date(booking.date_time).toLocaleString()}</p>
                    )}

                    {/* Finished-state summary */}
                    {isFinished && booking.status==="cancelled" && booking.decline_reason && (
                      <div style={{ background:"rgba(239,68,68,0.12)",borderRadius:8,padding:"8px 10px",marginBottom:10 }}>
                        <p style={{ fontSize:12,color:"#FCA5A5",margin:0 }}>Declined: {booking.decline_reason}</p>
                      </div>
                    )}
                    {isFinished && booking.status==="completed" && (
                      <p style={{ fontSize:12,color:"#6EE7B7",margin:"0 0 10px" }}>
                        🎉 Contract completed{booking.sessions_completed ? ` · ${booking.sessions_completed} session${booking.sessions_completed>1?"s":""} delivered` : ""}
                      </p>
                    )}

                   {/* Pending actions */}
                    {isPending && (
                      <div>
                        {(profile?.wallet_balance??0) <= 0 && (
                          <div style={{ background:"rgba(239,68,68,0.12)",border:"1px solid rgba(252,165,165,0.35)",borderRadius:10,padding:"8px 12px",marginBottom:8 }}>
                            <p style={{ fontSize:12,color:"#FCA5A5",margin:0,fontWeight:600 }}>⚠️ Wallet balance too low — top up to accept new bookings</p>
                          </div>
                        )}
                        <button onClick={()=>handleBookingAction(booking.id,"confirmed")} disabled={(profile?.wallet_balance??0) <= 0}
                          style={{ width:"100%",background:(profile?.wallet_balance??0)<=0?"rgba(255,255,255,0.15)":"#C9A25A",color:"#fff",border:"none",borderRadius:10,padding:"10px",fontSize:13,fontWeight:600,cursor:(profile?.wallet_balance??0)<=0?"not-allowed":"pointer",marginBottom:8 }}>
                          ✅ Accept Booking
                        </button>
                        {declineId === booking.id ? (
                          <div>
                            <textarea value={declineReason} onChange={e=>setDeclineReason(e.target.value)} placeholder="Reason for declining..." rows={2}
                              style={{ width:"100%",border:"1px solid rgba(255,255,255,0.25)",borderRadius:10,padding:"10px",color:"#fff",fontSize:13,outline:"none",resize:"none",boxSizing:"border-box",marginBottom:8,background:"rgba(255,255,255,0.08)" }}/>
                            <div style={{ display:"flex",gap:6 }}>
                              <button onClick={()=>handleDecline(booking.id)} style={{ flex:1,background:"#dc2626",color:"#fff",border:"none",borderRadius:10,padding:"8px",fontSize:13,cursor:"pointer" }}>Confirm Decline</button>
                              <button onClick={()=>{setDeclineId(null);setDeclineReason("");}} style={{ flex:1,background:"none",border:"1px solid rgba(255,255,255,0.25)",borderRadius:10,padding:"8px",fontSize:13,cursor:"pointer",color:"rgba(255,255,255,0.7)" }}>Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <button onClick={()=>setDeclineId(booking.id)}
                            style={{ width:"100%",background:"transparent",color:"#FCA5A5",border:"1px solid rgba(252,165,165,0.35)",borderRadius:10,padding:"8px",fontSize:13,cursor:"pointer" }}>
                            ✕ Decline Booking
                          </button>
                        )}
                      </div>
                    )}

                    {/* Active actions */}
                    {isConfirmed && (
                      <>
                        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
                          background:booking.payment_status==="paid"?"rgba(16,185,129,0.12)":"rgba(245,158,11,0.12)",
                          borderRadius:10, padding:"8px 12px", marginBottom:8 }}>
                          <span style={{ fontSize:12, fontWeight:600,
                            color:booking.payment_status==="paid"?"#6EE7B7":"#FCD34D" }}>
                            {booking.payment_status==="paid" ? "💰 Paid this cycle" : "⏳ Payment pending"}
                          </span>
                          {booking.payment_status!=="paid" && (
                            <button onClick={() => handleMarkPaid(booking.id)}
                              style={{ background:"#C9A25A", color:"#fff", border:"none", borderRadius:8,
                                padding:"5px 10px", fontSize:11, fontWeight:600, cursor:"pointer" }}>
                              Mark Paid
                            </button>
                          )}
                        </div>
                        <button onClick={() => setChatBooking(booking)}
                          style={{ width:"100%", background:"rgba(255,255,255,0.12)", color:"#fff",
                            border:"1px solid rgba(255,255,255,0.25)", borderRadius:10, padding:"10px",
                            fontSize:13, fontWeight:600, cursor:"pointer", marginBottom:8,
                            position:"relative" }}>
                          💬 Message {studentName.split(" ")[0]}
                          {unreadCounts[booking.id] > 0 && (
                            <span style={{ position:"absolute", top:-6, right:-6, background:"#D97706",
                              color:"#fff", borderRadius:"50%", width:18, height:18, fontSize:10,
                              display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700 }}>
                              {unreadCounts[booking.id]}
                            </span>
                          )}
                        </button>
                        <SessionTimer booking={booking} studentName={studentName} onFinish={handleFinishSession} onCancelSession={handleCancelSession} onStart={handleStartSession} walletBalance={profile?.wallet_balance} tutorHourlyRate={profile?.hourly_rate}/>
                        {!booking.session_start_time && (
                          <button onClick={() => { if (window.confirm(`End your contract with ${studentName}? This closes out the whole plan.`)) handleBookingAction(booking.id,"completed"); }}
                            style={{ width:"100%",background:"none",border:"1px solid rgba(255,255,255,0.2)",borderRadius:10,padding:"9px",fontSize:12,color:"rgba(255,255,255,0.6)",cursor:"pointer",marginTop:8 }}>
                            End Contract
                          </button>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── JOBS TAB ──────────────────────────────────────────────────── */}
        {activeTab === "jobs" && (
          <div className="fade-up">
            <div style={{ background:"#123329",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,padding:"16px 20px",marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.25)" }}>
              <p style={{ color:"#fff",fontSize:16,fontWeight:700,margin:"0 0 4px" }}>📢 Student Requests</p>
              <p style={{ color:"rgba(255,255,255,0.75)",fontSize:12,margin:0 }}>Browse open requests and place your best bid to win the job</p>
            </div>

            {jobsLoading && (
              <div style={{ textAlign:"center",padding:"40px 0" }}>
                <p style={{ color:"rgba(255,255,255,0.6)",fontSize:14 }}>Loading requests…</p>
              </div>
            )}

            {!jobsLoading && jobPosts.length === 0 && (
              <div style={{ textAlign:"center",padding:"48px 24px",background:"#123329",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16 }}>
                <div style={{ fontSize:48,marginBottom:12 }}>📭</div>
                <p style={{ color:"#fff",fontWeight:600,fontSize:15,margin:"0 0 6px" }}>No open requests right now</p>
                <p style={{ color:"rgba(255,255,255,0.6)",fontSize:13,margin:0 }}>Check back soon — new ones get posted daily</p>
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
                <div key={job.id} style={{ background:"rgba(255,255,255,0.20)",backdropFilter:"blur(24px) saturate(160%)",WebkitBackdropFilter:"blur(24px) saturate(160%)",borderRadius:20,padding:"18px",marginBottom:12,boxShadow:"0 2px 12px rgba(0,0,0,0.25)",border:alreadyApplied?"1.5px solid rgba(16,185,129,0.5)":"1px solid rgba(255,255,255,0.3)" }}>
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12 }}>
                    <div>
                      {studentName && (
                        <p style={{ fontSize:13,color:"rgba(255,255,255,0.7)",margin:"0 0 4px",display:"flex",alignItems:"center",gap:6 }}>
                          <span style={{ width:22,height:22,borderRadius:"50%",background:"rgba(255,255,255,0.25)",backdropFilter:"blur(10px)",display:"inline-flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:10,fontWeight:700,flexShrink:0 }}>
                            {studentName.charAt(0)}
                          </span>
                          {studentName}
                        </p>
                      )}
                      <p style={{ fontSize:16,fontWeight:700,color:"#fff",margin:"0 0 4px" }}>{job.subject}</p>
                      <p style={{ fontSize:13,color:"rgba(255,255,255,0.65)",margin:0 }}>{job.grade_level}</p>
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <p style={{ fontSize:15,fontWeight:700,color:"#fff",margin:"0 0 2px" }}>
                        {job.budget_min?.toLocaleString()}–{job.budget_max?.toLocaleString()} <span style={{ fontSize:11,fontWeight:400,color:"rgba(255,255,255,0.6)" }}>ETB/mo</span>
                      </p>
                      <p style={{ fontSize:12,color:"rgba(255,255,255,0.6)",margin:0 }}>{job.days_per_week}x / week</p>
                    </div>
                  </div>

                  {job.sub_city && (
                    <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:10 }}>
                      <span style={{ fontSize:13 }}>📍</span>
                      <span style={{ fontSize:13,color:"rgba(255,255,255,0.75)" }}>{job.sub_city} · Zone {job.zone}</span>
                      {tFee !== null && (
                        <span style={{ marginLeft:"auto",fontSize:11,background:"rgba(255,255,255,0.15)",color:tFee<=50?"#6EE7B7":"#FCD34D",borderRadius:6,padding:"2px 8px",fontWeight:600 }}>
                          🚗 {tFee} ETB transport
                        </span>
                      )}
                    </div>
                  )}

                  {job.notes && (
                    <div style={{ background:"rgba(255,255,255,0.1)",borderRadius:10,padding:"10px 12px",marginBottom:12,borderLeft:"3px solid rgba(255,255,255,0.3)" }}>
                      <p style={{ fontSize:12,color:"rgba(255,255,255,0.8)",margin:0,fontStyle:"italic",lineHeight:1.5 }}>{job.notes}</p>
                    </div>
                  )}

                  <p style={{ fontSize:11,color:"rgba(255,255,255,0.5)",margin:"0 0 12px" }}>
                    Posted {new Date(job.created_at).toLocaleDateString("en-US",{month:"short",day:"numeric"})}
                  </p>

                  {alreadyApplied ? (
                    <div style={{ background:"rgba(16,185,129,0.15)",borderRadius:12,padding:"12px",textAlign:"center" }}>
                      <p style={{ fontSize:13,color:"#6EE7B7",fontWeight:600,margin:0 }}>✅ You applied · Waiting for student response</p>
                    </div>
                  ) : (
                    <button onClick={()=>setApplyingJob(job)}
                      style={{ width:"100%",background:"#C9A25A",color:"#fff",border:"none",borderRadius:12,padding:"13px",fontSize:14,fontWeight:700,cursor:"pointer",boxShadow:"0 4px 14px rgba(217,119,6,0.4)" }}>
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
            <div style={{ position:"relative",borderRadius:24,padding:"22px 16px",overflow:"hidden",background:"rgba(255,255,255,0.20)",backdropFilter:"blur(24px) saturate(160%)",WebkitBackdropFilter:"blur(24px) saturate(160%)",border:"1px solid rgba(255,255,255,0.3)",boxShadow:"0 2px 12px rgba(0,0,0,0.25)" }}>
              <p style={{ fontSize:16,fontWeight:700,color:"#fff",margin:"0 0 16px",position:"relative" }}>Student Reviews ({ratings.length})</p>

              {ratings.length === 0 ? (
                <p style={{ color:"rgba(255,255,255,0.6)",fontSize:13,textAlign:"center",padding:"20px 0",position:"relative" }}>No reviews yet</p>
              ) : (
                <div style={{ display:"flex",flexDirection:"column",gap:14,position:"relative" }}>
                  {ratings.map((r,i)=>{
                    const avatarColors = ["#064E3B","#B45309","#1D4ED8","#7C3AED","#BE123C"];
                    const color = avatarColors[i % avatarColors.length];
                    return (
                      <div key={i} style={{ background:"#123329",border:"1px solid rgba(255,255,255,0.08)",borderRadius:14,padding:16 }}>
                        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8 }}>
                          <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                            <div style={{ width:36,height:36,borderRadius:"50%",background:color,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:700,color:"#fff",flexShrink:0 }}>
                              {(r.students?.users?.full_name??"S").charAt(0)}
                            </div>
                            <div>
                              <p style={{ fontSize:13,fontWeight:700,color:"#fff",margin:0 }}>{r.students?.users?.full_name??"Student"}</p>
                              {r.created_at && <p style={{ fontSize:11,color:"rgba(255,255,255,0.55)",margin:"2px 0 0" }}>{new Date(r.created_at).toLocaleDateString("en-US",{ month:"short",day:"numeric",year:"numeric" })}</p>}
                            </div>
                          </div>
                          <span style={{ color:"#FCD34D",fontSize:13,whiteSpace:"nowrap" }}>{"★".repeat(r.score)}{"☆".repeat(5-r.score)}</span>
                        </div>
                        {r.feedback_text && <p style={{ fontSize:13,color:"rgba(255,255,255,0.85)",margin:0,lineHeight:1.6 }}>{r.feedback_text}</p>}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom nav */}
      <div style={{ position:"fixed",bottom:14,left:14,right:14,background:"rgba(6,35,26,0.55)",backdropFilter:"blur(24px) saturate(160%)",WebkitBackdropFilter:"blur(24px) saturate(160%)",border:"1px solid rgba(255,255,255,0.15)",borderRadius:26,padding:"10px 8px",display:"flex",justifyContent:"space-around",boxShadow:"0 8px 24px rgba(0,0,0,0.45)",zIndex:100 }}>
        {[
          { id:"profile",icon:"👤",label:"Profile" },
          { id:"bookings",icon:"📅",label:"Bookings" },
          { id:"jobs",icon:"📢",label:"Jobs" },
          { id:"reviews",icon:"⭐",label:"Reviews" },
        ].map(tab=>(
          <button key={tab.id} onClick={()=>setActiveTab(tab.id)}
            style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:3,background:activeTab===tab.id?"rgba(217,119,6,0.28)":"none",border:activeTab===tab.id?"1px solid rgba(217,119,6,0.5)":"1px solid transparent",borderRadius:14,cursor:"pointer",position:"relative",padding:"5px 12px" }}>
            <span style={{ fontSize:17 }}>{tab.icon}</span>
            {tab.id==="bookings"&&pendingCount>0&&(
              <div style={{ position:"absolute",top:-2,right:4,width:16,height:16,background:"#D97706",borderRadius:"50%",fontSize:10,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700 }}>{pendingCount}</div>
            )}
            <span style={{ fontSize:11,color:activeTab===tab.id?"#fff":"rgba(255,255,255,0.6)",fontWeight:activeTab===tab.id?700:400 }}>{tab.label}</span>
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