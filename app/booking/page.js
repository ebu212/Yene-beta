"use client";
import { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function BookingForm() {
  const [tutor, setTutor] = useState(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [sessionType, setSessionType] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [success, setSuccess] = useState(false);
  const searchParams = useSearchParams();
  const tutorId = searchParams.get("tutorId");

  useEffect(() => {
    const fetchTutor = async () => {
      const { data } = await supabase
        .from("tutor_profiles")
        .select("*, users(full_name)")
        .eq("id", tutorId)
        .single();
      setTutor(data);
    };
    if (tutorId) fetchTutor();
  }, [tutorId]);

  const handleBooking = async () => {
    if (!selectedSubjects.length || !date || !time || !sessionType) {
      setError("Please fill in all fields and select at least one subject.");
      return;
    }

    setLoading(true);
    setError("");

    const studentUserId = localStorage.getItem("user_id");

    const { data: studentData } = await supabase
      .from("students")
      .select("id")
      .eq("user_id", studentUserId)
      .single();

    const dateTime = new Date(`${date}T${time}`).toISOString();

    const { error } = await supabase
      .from("bookings")
      .insert([{
        student_id: studentData?.id,
        tutor_id: tutorId,
        subject: selectedSubjects.join(", "),
        grade_level: tutor?.grade_levels?.[0],
        session_type: sessionType,
        hourly_rate: tutor?.hourly_rate,
        date_time: dateTime,
      }]);

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  };

  if (success) {
    return (
      <main style={{ minHeight: "100vh", background: "#F5ECD7", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div style={{ background: "#fff", borderRadius: 20, padding: "40px 24px", maxWidth: 400, width: "100%", textAlign: "center", boxShadow: "0 8px 32px rgba(0,0,0,0.1)" }}>
          <div style={{ width: 70, height: 70, borderRadius: "50%", background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 32 }}>
            ✅
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 600, color: "#064E3B", margin: "0 0 10px" }}>Booking Requested!</h2>
          <p style={{ fontSize: 14, color: "#888", margin: "0 0 28px", lineHeight: 1.6 }}>Your request has been sent to the tutor. You will be notified once they accept.</p>
          
            <a href="/student-dashboard?tab=profile"
            style={{ display: "block", background: "#064E3B", color: "#fff", borderRadius: 10, padding: "14px", fontSize: 15, fontWeight: 500, textDecoration: "none" }}>
            View My Bookings
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5ECD7] py-8 px-4">
      <div className="max-w-lg mx-auto">

        <div style={{ background: "#064E3B", borderRadius: 16, padding: "20px 24px", marginBottom: 20 }}>
          <h1 style={{ color: "#fff", fontSize: 22, fontWeight: 600, margin: "0 0 4px" }}>Book a Session</h1>
          {tutor && (
            <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 14, margin: 0 }}>with {tutor.users?.full_name}</p>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          {error && <p style={{ color: "#dc2626", fontSize: 13, marginBottom: 16 }}>{error}</p>}

          {tutor?.availability && Object.keys(tutor.availability).filter(d => tutor.availability[d]).length > 0 && (
            <div style={{ background: "#F5ECD7", borderRadius: 12, padding: "12px 16px", marginBottom: 16 }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: "#064E3B", margin: "0 0 8px" }}>Tutor Availability</p>
              {Object.entries(tutor.availability)
                .filter(([_, v]) => v)
                .map(([day, times]) => (
                  <div key={day} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}>
                    <p style={{ fontSize: 13, color: "#064E3B", margin: 0 }}>{day}</p>
                    <p style={{ fontSize: 13, color: "#888", margin: 0 }}>{times.from} — {times.to}</p>
                  </div>
                ))}
            </div>
          )}

          <div className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">Subjects for this session</label>
            <div className="flex flex-wrap gap-2">
              {tutor?.subjects?.map((subject) => (
                <button
                  key={subject}
                  onClick={() => {
                    if (selectedSubjects.includes(subject)) {
                      setSelectedSubjects(selectedSubjects.filter((s) => s !== subject));
                    } else {
                      setSelectedSubjects([...selectedSubjects, subject]);
                    }
                  }}
                  className={`px-4 py-2 rounded-full border text-sm ${selectedSubjects.includes(subject) ? "bg-[#064E3B] text-white" : "border-[#064E3B] text-[#064E3B]"}`}>
                  {subject}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">Session Type</label>
            <div className="flex gap-4">
              <button
                onClick={() => setSessionType("online")}
                className={`flex-1 py-2 rounded-lg border ${sessionType === "online" ? "bg-[#064E3B] text-white" : "border-[#064E3B] text-[#064E3B]"}`}>
                Online
              </button>
              <button
                onClick={() => setSessionType("face_to_face")}
                className={`flex-1 py-2 rounded-lg border ${sessionType === "face_to_face" ? "bg-[#064E3B] text-white" : "border-[#064E3B] text-[#064E3B]"}`}>
                Face to Face
              </button>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:border-[#064E3B] text-gray-900"
            />
          </div>

          <div className="mb-6">
            <label className="block text-gray-700 font-medium mb-2">Time</label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:border-[#064E3B] text-gray-900"
            />
          </div>

          <button
            onClick={handleBooking}
            disabled={loading}
            className="w-full bg-[#064E3B] text-white py-3 rounded-lg font-medium hover:bg-[#043D2E] disabled:opacity-50">
            {loading ? "Booking..." : "Confirm Booking"}
          </button>
        </div>
      </div>
    </main>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={<p className="text-center mt-20 text-gray-500">Loading...</p>}>
      <BookingForm />
    </Suspense>
  );
}