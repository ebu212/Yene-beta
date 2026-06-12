"use client";
import { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import Link from "next/link";

export default function StudentDashboard() {
  const [activeTab, setActiveTab] = useState("find");
  
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "profile") {
      setActiveTab("profile");
    }
  }, []);
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [myBookings, setMyBookings] = useState([]);
  const [student, setStudent] = useState(null);
  const [user, setUser] = useState(null);

  const SUBJECTS = ["Math", "English", "Physics", "Chemistry", "Biology", "History", "Geography"];

  useEffect(() => {
    const fetchData = async () => {
      const userId = localStorage.getItem("user_id");

      // Fetch user
      const { data: userData } = await supabase
        .from("users")
        .select("*")
        .eq("id", userId)
        .single();
      setUser(userData);

      // Fetch student profile
      const { data: studentData } = await supabase
        .from("students")
        .select("*")
        .eq("user_id", userId)
        .single();
      setStudent(studentData);

      // Fetch tutors
      const { data: tutorsData } = await supabase
        .from("tutor_profiles")
        .select("*, users(full_name, phone_number), ratings(score, feedback_text)")
        .order("rank_score", { ascending: false });
      setTutors(tutorsData || []);

      // Fetch bookings
      if (studentData) {
        const { data: bookingsData } = await supabase
          .from("bookings")
          .select("*, tutor_profiles(*, users(full_name))")
          .eq("student_id", studentData.id)
          .order("date_time", { ascending: false });
        setMyBookings(bookingsData || []);
      }

      setLoading(false);
    };

    fetchData();
  }, []);

  const filteredTutors = tutors.filter((tutor) => {
    const matchesSearch = tutor.users?.full_name?.toLowerCase().includes(search.toLowerCase());
    const matchesSubject = selectedSubject ? tutor.subjects?.includes(selectedSubject) : true;
    return matchesSearch && matchesSubject;
  });

  if (loading) return <p style={{ textAlign: "center", marginTop: 80, color: "#064E3B" }}>Loading...</p>;

  return (
    <main style={{ minHeight: "100vh", background: "#F5ECD7", paddingBottom: 40 }}>

      {/* Header */}
      <div style={{ background: "#064E3B", padding: "20px 24px 60px" }}>
        <h1 style={{ color: "#fff", fontSize: 22, fontWeight: 600, margin: "0 0 4px" }}>የኔTutor</h1>
        <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: 0 }}>Welcome, {user?.full_name?.split(" ")[0]}</p>
      </div>

      {/* Tabs */}
      <div style={{ margin: "-30px 20px 0", background: "#fff", borderRadius: 16, padding: "6px", display: "flex", gap: 6, boxShadow: "0 4px 16px rgba(0,0,0,0.08)", marginBottom: 20 }}>
        <button
          onClick={() => setActiveTab("find")}
          style={{ flex: 1, padding: "10px", borderRadius: 12, border: "none", background: activeTab === "find" ? "#064E3B" : "transparent", color: activeTab === "find" ? "#fff" : "#888", fontSize: 14, fontWeight: 500, cursor: "pointer" }}>
          Find Tutors
        </button>
        <button
          onClick={() => setActiveTab("profile")}
          style={{ flex: 1, padding: "10px", borderRadius: 12, border: "none", background: activeTab === "profile" ? "#064E3B" : "transparent", color: activeTab === "profile" ? "#fff" : "#888", fontSize: 14, fontWeight: 500, cursor: "pointer" }}>
          My Profile
        </button>
      </div>

      <div style={{ padding: "0 20px" }}>

        {/* FIND TUTORS TAB */}
        {activeTab === "find" && (
          <div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tutors by name..."
              style={{ width: "100%", border: "none", borderRadius: 12, padding: "12px 16px", fontSize: 14, color: "#111", background: "#fff", boxSizing: "border-box", marginBottom: 12, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
            />

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
              <button
                onClick={() => setSelectedSubject("")}
                style={{ padding: "8px 14px", borderRadius: 20, border: `1.5px solid ${selectedSubject === "" ? "#064E3B" : "#e5e7eb"}`, background: selectedSubject === "" ? "#064E3B" : "#fff", color: selectedSubject === "" ? "#fff" : "#444", fontSize: 13, cursor: "pointer" }}>
                All
              </button>
              {SUBJECTS.map((subject) => (
                <button
                  key={subject}
                  onClick={() => setSelectedSubject(subject)}
                  style={{ padding: "8px 14px", borderRadius: 20, border: `1.5px solid ${selectedSubject === subject ? "#064E3B" : "#e5e7eb"}`, background: selectedSubject === subject ? "#064E3B" : "#fff", color: selectedSubject === subject ? "#fff" : "#444", fontSize: 13, cursor: "pointer" }}>
                  {subject}
                </button>
              ))}
            </div>

            {filteredTutors.length === 0 ? (
              <p style={{ textAlign: "center", color: "#888", padding: "40px 0" }}>No tutors found.</p>
            ) : (
              filteredTutors.map((tutor) => (
                <div key={tutor.id} style={{ background: "#fff", borderRadius: 16, padding: "16px", marginBottom: 12, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 44, height: 44, borderRadius: "50%", background: "#064E3B", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 600, color: "#fff", flexShrink: 0 }}>
                        {tutor.users?.full_name?.charAt(0)}
                      </div>
                      <div>
                        <a href={`/tutor-profile/${tutor.id}`} style={{ textDecoration: "none" }}>
                          <p style={{ fontWeight: 600, fontSize: 15, color: "#064E3B", margin: "0 0 2px" }}>{tutor.users?.full_name}</p>
                        </a>
                        <p style={{ fontSize: 12, color: "#888", margin: 0 }}>{tutor.subjects?.join(", ")}</p>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <p style={{ fontSize: 14, fontWeight: 600, color: "#064E3B", margin: "0 0 2px" }}>{tutor.hourly_rate} ETB/hr</p>
                      <p style={{ fontSize: 11, color: "#888", margin: 0 }}>Rank: {tutor.rank_score}</p>
                    </div>
                  </div>

                  <p style={{ fontSize: 13, color: "#666", margin: "0 0 10px", lineHeight: 1.5 }}>{tutor.bio}</p>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                    {tutor.grade_levels?.map((grade) => (
                      <span key={grade} style={{ background: "#F5ECD7", color: "#064E3B", borderRadius: 20, padding: "4px 12px", fontSize: 12 }}>{grade}</span>
                    ))}
                  </div>

                  {tutor.ratings && tutor.ratings.length > 0 && (
                    <div style={{ borderTop: "0.5px solid #f0f0f0", paddingTop: 10, marginBottom: 12 }}>
                      <p style={{ fontSize: 12, color: "#888", marginBottom: 6 }}>What students say:</p>
                      {tutor.ratings.slice(0, 2).map((r, i) => (
                        <div key={i} style={{ marginBottom: 4 }}>
                          <span style={{ color: "#D97706", fontSize: 12 }}>{"★".repeat(r.score)}{"☆".repeat(5 - r.score)}</span>
                          {r.feedback_text && <p style={{ fontSize: 12, color: "#555", margin: "2px 0 0" }}>"{r.feedback_text}"</p>}
                        </div>
                      ))}
                    </div>
                  )}

                  <Link
                    href={`/booking?tutorId=${tutor.id}`}
                    style={{ display: "block", width: "100%", background: "#064E3B", color: "#fff", borderRadius: 10, padding: "12px", fontSize: 14, fontWeight: 500, textAlign: "center", textDecoration: "none", boxSizing: "border-box" }}>
                    Book This Tutor
                  </Link>
                </div>
              ))
            )}
          </div>
        )}

        {/* MY PROFILE TAB */}
        {activeTab === "profile" && (
          <div>
            {/* Profile card */}
            <div style={{ background: "#fff", borderRadius: 16, padding: "20px", marginBottom: 16, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
                <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#064E3B", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 600, color: "#fff" }}>
                  {user?.full_name?.charAt(0)}
                </div>
                <div>
                  <p style={{ fontWeight: 600, fontSize: 17, color: "#064E3B", margin: "0 0 2px" }}>{user?.full_name}</p>
                  <p style={{ fontSize: 13, color: "#888", margin: 0 }}>{user?.phone_number}</p>
                </div>
              </div>

              <div style={{ borderTop: "0.5px solid #f0f0f0", paddingTop: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "0.5px solid #f5f5f5" }}>
                  <p style={{ fontSize: 13, color: "#888", margin: 0 }}>Grade</p>
                  <p style={{ fontSize: 13, color: "#064E3B", fontWeight: 500, margin: 0 }}>{student?.grade_level ?? "—"}</p>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "0.5px solid #f5f5f5" }}>
                  <p style={{ fontSize: 13, color: "#888", margin: 0 }}>Age</p>
                  <p style={{ fontSize: 13, color: "#064E3B", fontWeight: 500, margin: 0 }}>{student?.age ?? "—"}</p>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "0.5px solid #f5f5f5" }}>
                  <p style={{ fontSize: 13, color: "#888", margin: 0 }}>School</p>
                  <p style={{ fontSize: 13, color: "#064E3B", fontWeight: 500, margin: 0 }}>{student?.school_name ?? "—"}</p>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "0.5px solid #f5f5f5" }}>
                  <p style={{ fontSize: 13, color: "#888", margin: 0 }}>Parent / Guardian</p>
                  <p style={{ fontSize: 13, color: "#064E3B", fontWeight: 500, margin: 0 }}>{student?.parent_name ?? "—"}</p>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
                  <p style={{ fontSize: 13, color: "#888", margin: 0 }}>Parent Phone</p>
                  <p style={{ fontSize: 13, color: "#064E3B", fontWeight: 500, margin: 0 }}>{student?.parent_phone ?? "—"}</p>
                </div>
              </div>
            </div>

            {/* Subjects */}
            <div style={{ background: "#fff", borderRadius: 16, padding: "16px", marginBottom: 16, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
              <p style={{ fontSize: 14, fontWeight: 600, color: "#064E3B", margin: "0 0 10px" }}>Subjects</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {student?.subjects?.map((s) => (
                  <span key={s} style={{ background: "#ECFDF5", color: "#064E3B", borderRadius: 20, padding: "6px 14px", fontSize: 13 }}>{s}</span>
                )) ?? <p style={{ fontSize: 13, color: "#888", margin: 0 }}>No subjects added</p>}
              </div>
            </div>

            {/* My Bookings */}
            <div style={{ background: "#fff", borderRadius: 16, padding: "16px", boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
              <p style={{ fontSize: 14, fontWeight: 600, color: "#064E3B", margin: "0 0 12px" }}>My Sessions</p>
              {myBookings.length === 0 ? (
                <p style={{ fontSize: 13, color: "#888", textAlign: "center", padding: "20px 0" }}>No sessions yet</p>
              ) : (
                myBookings.map((booking) => (
                  <div key={booking.id} style={{ borderBottom: "0.5px solid #f0f0f0", paddingBottom: 12, marginBottom: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <p style={{ fontWeight: 500, fontSize: 14, color: "#064E3B", margin: "0 0 2px" }}>{booking.tutor_profiles?.users?.full_name}</p>
                        <p style={{ fontSize: 12, color: "#888", margin: "0 0 2px" }}>{booking.subject}</p>
                        <p style={{ fontSize: 12, color: "#888", margin: 0 }}>{new Date(booking.date_time).toLocaleString()}</p>
                      </div>
                      <span style={{ fontSize: 11, padding: "4px 10px", borderRadius: 20, fontWeight: 500, background: booking.status === "pending" ? "#FEF9C3" : booking.status === "confirmed" ? "#ECFDF5" : booking.status === "completed" ? "#DCFCE7" : "#FEE2E2", color: booking.status === "pending" ? "#854D0E" : booking.status === "confirmed" ? "#064E3B" : booking.status === "completed" ? "#166534" : "#991B1B" }}>
                        {booking.status}
                      </span>
                    </div>
                    {booking.status === "completed" && (
                      <Link
                        href={`/rating?bookingId=${booking.id}`}
                        style={{ display: "block", marginTop: 8, background: "#D97706", color: "#fff", borderRadius: 8, padding: "8px", fontSize: 13, fontWeight: 500, textAlign: "center", textDecoration: "none" }}>
                        Rate This Session
                      </Link>
                    )}
                    {booking.status === "cancelled" && booking.subject?.startsWith("DECLINED:") && (
                      <div style={{ marginTop: 8, background: "#FEE2E2", borderRadius: 8, padding: "8px 12px" }}>
                        <p style={{ fontSize: 12, color: "#991B1B", margin: 0 }}>
                          Declined: {booking.subject.replace("DECLINED: ", "")}
                        </p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </div>
    </main>
  );
}