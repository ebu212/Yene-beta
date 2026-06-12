"use client";
import { useState, useEffect } from "react";
import { supabase } from "../../supabaseClient";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

export default function TutorProfile() {
  const [tutor, setTutor] = useState(null);
  const [user, setUser] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const params = useParams();
  const router = useRouter();
  const tutorId = params.id;

  useEffect(() => {
    const fetchTutor = async () => {
      const { data: profileData } = await supabase
        .from("tutor_profiles")
        .select("*, users(full_name, phone_number)")
        .eq("id", tutorId)
        .single();

      const { data: ratingsData } = await supabase
        .from("ratings")
        .select("score, feedback_text, created_at, students(users(full_name))")
        .eq("tutor_id", tutorId)
        .order("created_at", { ascending: false });

      setTutor(profileData);
      setUser(profileData?.users);
      setRatings(ratingsData || []);
      setLoading(false);
    };

    if (tutorId) fetchTutor();
  }, [tutorId]);

  const avgRating = ratings.length
    ? (ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length).toFixed(1)
    : null;

  if (loading) return <p style={{ textAlign: "center", marginTop: 80, color: "#064E3B" }}>Loading...</p>;

  return (
    <main style={{ minHeight: "100vh", background: "#F5ECD7", paddingBottom: 40 }}>

      {/* Header */}
      <div style={{ background: "#064E3B", padding: "20px 24px 40px" }}>
        <button onClick={() => router.back()} style={{ background: "none", border: "none", color: "#fff", fontSize: 16, cursor: "pointer", marginBottom: 16 }}>← Back</button>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 600, color: "#fff" }}>
            {user?.full_name?.charAt(0)}
          </div>
          <div>
            <h1 style={{ color: "#fff", fontSize: 22, fontWeight: 600, margin: "0 0 4px" }}>{user?.full_name}</h1>
            <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: 0 }}>{tutor?.subjects?.join(", ")}</p>
          </div>
        </div>
      </div>

      <div style={{ padding: "0 20px", marginTop: -20 }}>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 16 }}>
          <div style={{ background: "#fff", borderRadius: 16, padding: "14px 10px", textAlign: "center" }}>
            <p style={{ fontSize: 22, fontWeight: 600, color: "#064E3B", margin: 0 }}>{tutor?.rank_score ?? 0}</p>
            <p style={{ fontSize: 11, color: "#888", margin: "4px 0 0" }}>Rank</p>
          </div>
          <div style={{ background: "#fff", borderRadius: 16, padding: "14px 10px", textAlign: "center" }}>
            <p style={{ fontSize: 22, fontWeight: 600, color: "#064E3B", margin: 0 }}>{tutor?.total_jobs_completed ?? 0}</p>
            <p style={{ fontSize: 11, color: "#888", margin: "4px 0 0" }}>Sessions</p>
          </div>
          <div style={{ background: "#fff", borderRadius: 16, padding: "14px 10px", textAlign: "center" }}>
            <p style={{ fontSize: 22, fontWeight: 600, color: "#064E3B", margin: 0 }}>{avgRating ?? "—"}</p>
            <p style={{ fontSize: 11, color: "#888", margin: "4px 0 0" }}>Rating</p>
          </div>
        </div>

        {/* About */}
        <div style={{ background: "#fff", borderRadius: 16, padding: "16px", marginBottom: 16 }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: "#064E3B", margin: "0 0 8px" }}>About</p>
          <p style={{ fontSize: 14, color: "#555", margin: 0, lineHeight: 1.6 }}>{tutor?.bio}</p>
        </div>

        {/* Subjects */}
        <div style={{ background: "#fff", borderRadius: 16, padding: "16px", marginBottom: 16 }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: "#064E3B", margin: "0 0 10px" }}>Subjects</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {tutor?.subjects?.map((s) => (
              <span key={s} style={{ background: "#ECFDF5", color: "#064E3B", borderRadius: 20, padding: "6px 14px", fontSize: 13 }}>{s}</span>
            ))}
          </div>
        </div>

        {/* Grade levels */}
        <div style={{ background: "#fff", borderRadius: 16, padding: "16px", marginBottom: 16 }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: "#064E3B", margin: "0 0 10px" }}>Grade Levels</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {tutor?.grade_levels?.map((g) => (
              <span key={g} style={{ background: "#F5ECD7", color: "#064E3B", borderRadius: 20, padding: "6px 14px", fontSize: 13 }}>{g}</span>
            ))}
          </div>
        </div>

        {/* Hourly rate */}
        <div style={{ background: "#fff", borderRadius: 16, padding: "16px", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: "#064E3B", margin: 0 }}>Hourly Rate</p>
          <p style={{ fontSize: 18, fontWeight: 600, color: "#064E3B", margin: 0 }}>{tutor?.hourly_rate} ETB</p>
        </div>

        {/* Availability */}
        {tutor?.availability && Object.keys(tutor.availability).filter(d => tutor.availability[d]).length > 0 && (
          <div style={{ background: "#fff", borderRadius: 16, padding: "16px", marginBottom: 16 }}>
            <p style={{ fontSize: 14, fontWeight: 600, color: "#064E3B", margin: "0 0 12px" }}>Availability</p>
            {Object.entries(tutor.availability)
              .filter(([_, v]) => v)
              .map(([day, times]) => (
                <div key={day} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "0.5px solid #f0f0f0" }}>
                  <p style={{ fontSize: 14, color: "#064E3B", fontWeight: 500, margin: 0 }}>{day}</p>
                  <p style={{ fontSize: 13, color: "#888", margin: 0 }}>{times.from} — {times.to}</p>
                </div>
              ))}
          </div>
        )}

        {/* Reviews */}
        {ratings.length > 0 && (
          <div style={{ background: "#fff", borderRadius: 16, padding: "16px", marginBottom: 20 }}>
            <p style={{ fontSize: 14, fontWeight: 600, color: "#064E3B", margin: "0 0 12px" }}>Student Reviews ({ratings.length})</p>
            {ratings.map((r, i) => (
              <div key={i} style={{ borderBottom: i < ratings.length - 1 ? "0.5px solid #f0f0f0" : "none", paddingBottom: 12, marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <p style={{ fontSize: 13, fontWeight: 500, color: "#064E3B", margin: 0 }}>{r.students?.users?.full_name ?? "Student"}</p>
                  <span style={{ color: "#D97706", fontSize: 13 }}>{"★".repeat(r.score)}{"☆".repeat(5 - r.score)}</span>
                </div>
                {r.feedback_text && <p style={{ fontSize: 13, color: "#666", margin: 0 }}>"{r.feedback_text}"</p>}
              </div>
            ))}
          </div>
        )}

        {/* Book button */}
        <Link
          href={`/booking?tutorId=${tutorId}`}
          style={{ display: "block", width: "100%", background: "#064E3B", color: "#fff", borderRadius: 12, padding: "16px", fontSize: 16, fontWeight: 500, textAlign: "center", textDecoration: "none", boxSizing: "border-box" }}>
          Book This Tutor
        </Link>

      </div>
    </main>
  );
}