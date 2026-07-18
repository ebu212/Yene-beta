"use client";
import { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function RatingForm() {
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("bookingId");

  useEffect(() => {
    const fetchBooking = async () => {
      const { data } = await supabase
        .from("bookings")
        .select("*, tutor_profiles(*, users(full_name))")
        .eq("id", bookingId)
        .single();
      setBooking(data);
    };

    if (bookingId) fetchBooking();
  }, [bookingId]);

  const handleRating = async () => {
    if (score === 0) {
      setError("Please select a star rating.");
      return;
    }

    setLoading(true);
    setError("");
    
    const { data: existingRating } = await supabase
      .from("ratings")
      .select("id")
      .eq("booking_id", bookingId)
      .single();

    if (existingRating) {
      setError("You have already rated this session.");
      setLoading(false);
      return;
    }
    

    const studentUserId = localStorage.getItem("user_id");

    const { data: studentData } = await supabase
      .from("students")
      .select("id")
      .eq("user_id", studentUserId)
      .single();

    const { error } = await supabase
      .from("ratings")
      .insert([{
        booking_id: bookingId,
        student_id: studentData?.id,
        tutor_id: booking?.tutor_id,
        score,
        feedback_text: feedback,
      }]);

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    // Update tutor rank score based on rating
    const rankBonus = score * 2;
    await supabase
      .from("tutor_profiles")
      .update({ rank_score: (booking?.tutor_profiles?.rank_score ?? 0) + rankBonus })
      .eq("id", booking?.tutor_id);

    router.push("/student-dashboard");
  };

  return (
    <main style={{ minHeight:"100vh", background:"#0A2A20", padding:"32px 16px", position:"relative", overflow:"hidden" }}>
      <div style={{ position:"fixed",width:220,height:220,borderRadius:"50%",background:"#10b981",top:-60,left:-60,filter:"blur(60px)",opacity:0.18,pointerEvents:"none" }}/>
      <div style={{ position:"fixed",width:170,height:170,borderRadius:"50%",background:"#C9A25A",bottom:-60,right:-60,filter:"blur(60px)",opacity:0.16,pointerEvents:"none" }}/>
      <div style={{ maxWidth:480, margin:"0 auto", position:"relative" }}>
        <div style={{ background:"linear-gradient(160deg, #0a3d2c 0%, #06231a 100%)",borderRadius:28,padding:"26px 24px",boxShadow:"0 30px 80px rgba(0,0,0,0.5)",position:"relative",overflow:"hidden" }}>
          <div style={{ position:"absolute",width:170,height:170,borderRadius:"50%",background:"#10b981",top:-50,left:-50,filter:"blur(50px)",opacity:0.25,pointerEvents:"none" }}/>
          <div style={{ position:"absolute",width:140,height:140,borderRadius:"50%",background:"#C9A25A",bottom:-40,right:-40,filter:"blur(50px)",opacity:0.2,pointerEvents:"none" }}/>

          <div style={{ position:"relative" }}>
            <h1 style={{ fontSize:20, fontWeight:800, color:"#fff", margin:"0 0 4px" }}>Rate Your Session</h1>
            {booking && (
              <p style={{ fontSize:13, color:"rgba(255,255,255,0.6)", margin:0 }}>with <span style={{ fontWeight:600, color:"#F5ECD7" }}>{booking.tutor_profiles?.users?.full_name}</span></p>
            )}
          </div>

          <div style={{ height:1, background:"rgba(255,255,255,0.12)", margin:"20px 0" }}/>

          <div style={{ position:"relative" }}>
            {error && <div style={{ color:"#FCA5A5",fontSize:13,marginBottom:16,background:"rgba(239,68,68,0.18)",border:"1px solid rgba(252,165,165,0.4)",padding:"10px 14px",borderRadius:10 }}>{error}</div>}

            <div style={{ marginBottom:22 }}>
              <p style={{ fontSize:13, color:"rgba(255,255,255,0.75)", fontWeight:600, margin:"0 0 12px", textAlign:"center" }}>How was your session?</p>
              <div style={{ display:"flex", gap:10, justifyContent:"center" }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setScore(star)}
                    style={{ fontSize:36, background:"none", border:"none", cursor:"pointer", transition:"transform 0.15s ease", color: score >= star ? "#FCD34D" : "rgba(255,255,255,0.25)" }}>
                    ★
                  </button>
                ))}
              </div>
              {score > 0 && (
                <p style={{ textAlign:"center", color:"rgba(255,255,255,0.6)", fontSize:13, margin:"8px 0 0" }}>
                  {score === 1 ? "Poor" : score === 2 ? "Fair" : score === 3 ? "Good" : score === 4 ? "Very Good" : "Excellent"}
                </p>
              )}
            </div>

            <div style={{ background:"rgba(255,255,255,0.12)",backdropFilter:"blur(16px)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:16,padding:16,marginBottom:20 }}>
              <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:"0 0 8px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Feedback (optional)</p>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Tell others about your experience..."
                rows={4}
                style={{ width:"100%",border:"1px solid rgba(255,255,255,0.3)",borderRadius:10,padding:"11px 14px",fontSize:14,color:"#111",outline:"none",resize:"none",boxSizing:"border-box",lineHeight:1.6,background:"rgba(255,255,255,0.92)" }}
              />
            </div>

            <button
              onClick={handleRating}
              disabled={loading}
              style={{ width:"100%",background:"#C9A25A",color:"#fff",border:"none",borderRadius:14,padding:"15px",fontSize:16,fontWeight:700,cursor:"pointer",opacity:loading?0.7:1,boxShadow:"0 4px 14px rgba(217,119,6,0.4)" }}>
              {loading ? "Submitting..." : "Submit Rating"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function RatingPage() {
  return (
    <Suspense fallback={<p className="text-center mt-20 text-gray-500">Loading...</p>}>
      <RatingForm />
    </Suspense>
  );
}