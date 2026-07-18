"use client";
import { useState, useEffect } from "react";
import { supabase } from "../../supabaseClient";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

function Avatar({ name, size = 64, fontSize = 26 }) {
  const initials = name?.split(" ").slice(0, 2).map(w => w[0]).join("") ?? "?";
  const hue = name ? [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360 : 160;
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: `hsl(${hue},45%,32%)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize, fontWeight: 700, color: "#fff", flexShrink: 0, border: "2px solid rgba(255,255,255,0.3)" }}>
      {initials}
    </div>
  );
}

function StarRow({ score, size = 13 }) {
  return (
    <span style={{ display: "inline-flex", gap: 1 }}>
      {[1, 2, 3, 4, 5].map(i => (
        <span key={i} style={{ color: i <= score ? "#C9A25A" : "#E5E7EB", fontSize: size }}>★</span>
      ))}
    </span>
  );
}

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

  if (loading) return (
    <main style={{ minHeight: "100vh", background: "#F7F8FA", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <p style={{ color: "#064E3B", fontSize: 14 }}>Loading…</p>
    </main>
  );

  return (
    <main style={{ minHeight: "100vh", background: "#F7F8FA", paddingBottom: 110, fontFamily: "system-ui,sans-serif" }}>

      {/* Header */}
      <div style={{ background: "#064E3B", padding: "20px 20px 56px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -30, right: -30, width: 140, height: 140, borderRadius: "50%", background: "rgba(201,162,90,0.12)", pointerEvents: "none" }} />
        <button onClick={() => router.back()} style={{ display: "flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 30, padding: "7px 14px", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer", marginBottom: 18 }}>
          ← Back
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 16, position: "relative" }}>
          <Avatar name={user?.full_name} />
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <h1 style={{ color: "#fff", fontSize: 21, fontWeight: 700, margin: 0 }}>{user?.full_name}</h1>
              {tutor?.verified && (
                <span style={{ fontSize: 10, fontWeight: 700, background: "rgba(110,231,183,0.18)", color: "#6EE7B7", border: "1px solid rgba(110,231,183,0.35)", borderRadius: 20, padding: "3px 9px", display: "flex", alignItems: "center", gap: 3 }}>🛡 Verified</span>
              )}
            </div>
            <p style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, margin: 0 }}>{tutor?.subjects?.join(" · ")}</p>
            {tutor?.sub_city && (
              <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, margin: "4px 0 0" }}>📍 {tutor.sub_city} · Zone {tutor.zone}</p>
            )}
          </div>
        </div>
      </div>

      <div style={{ padding: "0 18px", marginTop: -32, position: "relative" }}>

        {/* Stat ledger */}
        <div style={{ background: "#fff", borderRadius: 16, border: "1px solid rgba(6,78,59,0.08)", boxShadow: "0 4px 16px rgba(0,0,0,0.06)", padding: "16px 8px", marginBottom: 14, display: "grid", gridTemplateColumns: "1fr 1fr 1fr" }}>
          {[
            { label: "Sessions", value: tutor?.total_jobs_completed ?? 0 },
            { label: "Rank", value: tutor?.rank_score ?? 0 },
            { label: "Rating", value: avgRating ?? "—" },
          ].map((s, i) => (
            <div key={s.label} style={{ textAlign: "center", borderLeft: i > 0 ? "1px solid #F0F0F0" : "none" }}>
              <p style={{ fontSize: 20, fontWeight: 800, color: "#064E3B", margin: 0 }}>{s.value}</p>
              <p style={{ fontSize: 10, color: "#9CA3AF", margin: "4px 0 0", textTransform: "uppercase", letterSpacing: 0.4, fontWeight: 600 }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* Rate highlight */}
        <div style={{ background: "linear-gradient(135deg, #F5ECD7 0%, #EADFC3 100%)", border: "1px solid rgba(255,255,255,0.5)", borderRadius: 16, padding: "16px 18px", marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: "0 6px 18px rgba(0,0,0,0.08)" }}>
          <div>
            <p style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: 0.6, color: "rgba(6,78,59,0.6)", fontWeight: 700, margin: "0 0 4px" }}>Hourly Rate</p>
            <p style={{ fontSize: 24, fontWeight: 800, color: "#064E3B", margin: 0 }}>{tutor?.hourly_rate} <span style={{ fontSize: 13, fontWeight: 500 }}>ETB/hr</span></p>
          </div>
          <span style={{ fontSize: 30 }}>💰</span>
        </div>

        {/* About */}
        <div style={{ background: "#fff", borderRadius: 16, border: "1px solid rgba(6,78,59,0.08)", boxShadow: "0 2px 10px rgba(0,0,0,0.05)", padding: 18, marginBottom: 14 }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: 0.5, margin: "0 0 8px" }}>About</p>
          <p style={{ fontSize: 14, color: "#374151", margin: 0, lineHeight: 1.7 }}>{tutor?.bio}</p>
        </div>

        {/* Subjects */}
        <div style={{ background: "#fff", borderRadius: 16, border: "1px solid rgba(6,78,59,0.08)", boxShadow: "0 2px 10px rgba(0,0,0,0.05)", padding: 18, marginBottom: 14 }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: 0.5, margin: "0 0 10px" }}>Subjects</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {tutor?.subjects?.map((s) => (
              <span key={s} style={{ background: "#F0FDF4", color: "#166534", border: "1px solid #D1FAE5", borderRadius: 20, padding: "6px 14px", fontSize: 13, fontWeight: 600 }}>{s}</span>
            ))}
          </div>
        </div>

        {/* Grade levels */}
        <div style={{ background: "#fff", borderRadius: 16, border: "1px solid rgba(6,78,59,0.08)", boxShadow: "0 2px 10px rgba(0,0,0,0.05)", padding: 18, marginBottom: 14 }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: 0.5, margin: "0 0 10px" }}>Grade Levels</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {tutor?.grade_levels?.map((g) => (
              <span key={g} style={{ background: "#F6ECD9", color: "#8A6B33", border: "1px solid #EADFC3", borderRadius: 20, padding: "6px 14px", fontSize: 13, fontWeight: 600 }}>{g}</span>
            ))}
          </div>
        </div>

        {/* Availability */}
        {tutor?.availability && Object.keys(tutor.availability).filter(d => tutor.availability[d]).length > 0 && (
          <div style={{ background: "#fff", borderRadius: 16, border: "1px solid rgba(6,78,59,0.08)", boxShadow: "0 2px 10px rgba(0,0,0,0.05)", padding: 18, marginBottom: 14 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: 0.5, margin: "0 0 10px" }}>Availability</p>
            {Object.entries(tutor.availability)
              .filter(([_, v]) => v)
              .map(([day, times], i, arr) => (
                <div key={day} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: i < arr.length - 1 ? "1px solid #F3F4F6" : "none" }}>
                  <p style={{ fontSize: 13, color: "#111827", fontWeight: 600, margin: 0 }}>{day}</p>
                  <p style={{ fontSize: 13, color: "#9CA3AF", margin: 0 }}>{times.from} — {times.to}</p>
                </div>
              ))}
          </div>
        )}

        {/* Reviews */}
        {ratings.length > 0 && (
          <div style={{ background: "#fff", borderRadius: 16, border: "1px solid rgba(6,78,59,0.08)", boxShadow: "0 2px 10px rgba(0,0,0,0.05)", padding: 18, marginBottom: 14 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: 0.5, margin: "0 0 12px" }}>Student Reviews ({ratings.length})</p>
            {ratings.map((r, i) => (
              <div key={i} style={{ display: "flex", gap: 10, borderBottom: i < ratings.length - 1 ? "1px solid #F3F4F6" : "none", paddingBottom: 12, marginBottom: 12 }}>
                <Avatar name={r.students?.users?.full_name ?? "Student"} size={34} fontSize={13} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                    <p style={{ fontSize: 13, fontWeight: 700, color: "#111827", margin: 0 }}>{r.students?.users?.full_name ?? "Student"}</p>
                    <StarRow score={r.score} />
                  </div>
                  {r.feedback_text && <p style={{ fontSize: 13, color: "#6B7280", margin: 0, lineHeight: 1.5 }}>{r.feedback_text}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sticky book bar */}
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "#fff", borderTop: "1px solid #F0F0F0", padding: "12px 18px 20px", boxShadow: "0 -4px 20px rgba(0,0,0,0.06)", zIndex: 100 }}>
        <Link
          href={`/booking?tutorId=${tutorId}`}
          style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", background: "#064E3B", color: "#fff", borderRadius: 14, padding: "15px", fontSize: 15, fontWeight: 700, textAlign: "center", textDecoration: "none", boxSizing: "border-box" }}>
          Book This Tutor — {tutor?.hourly_rate} ETB/hr →
        </Link>
      </div>
    </main>
  );
}