"use client";
import { useState } from "react";
import { supabase } from "../supabaseClient";
import { useRouter } from "next/navigation";

const GRADES = ["Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6", "Grade 7", "Grade 8", "Grade 9", "Grade 10", "Grade 11", "Grade 12"];
const SUBJECTS = ["Math", "English", "Physics", "Chemistry", "Biology", "History", "Geography"];

export default function StudentProfileSetup() {
  const [gradeLevel, setGradeLevel] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [age, setAge] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [parentName, setParentName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const toggleSubject = (subject) => {
    if (subjects.includes(subject)) {
      setSubjects(subjects.filter((s) => s !== subject));
    } else {
      setSubjects([...subjects, subject]);
    }
  };

  const handleSubmit = async () => {
    if (!gradeLevel || !subjects.length || !age || !schoolName || !parentName || !parentPhone) {
      setError("Please fill in all required fields.");
      return;
    }

    if (isNaN(age) || age < 5 || age > 25) {
      setError("Please enter a valid age between 5 and 25.");
      return;
    }

    if (parentPhone && parentPhone.length !== 10) {
      setError("Parent phone number must be exactly 10 digits.");
      return;
    }

    setLoading(true);
    setError("");

    const userId = localStorage.getItem("user_id");

    const { error } = await supabase
      .from("students")
      .update({
        grade_level: gradeLevel,
        subjects: subjects,
        age: parseInt(age),
        school_name: schoolName,
        parent_name: parentName,
        parent_phone: parentPhone,
        parent_name: note,
      })
      .eq("user_id", userId);

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/student-dashboard");
  };

  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(160deg, #0a6648 0%, #c8d9c2 100%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px" }}>

      <div style={{ width: 90, height: 90, borderRadius: "50%", background: "#064E3B", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, border: "4px solid rgba(255,255,255,0.2)" }}>
        <span style={{ fontSize: 32, color: "#F5ECD7", fontWeight: 600 }}>Y</span>
      </div>

      <h1 style={{ color: "#fff", fontSize: 26, fontWeight: 600, margin: "0 0 4px" }}>የኔTutor</h1>
      <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: "0 0 28px" }}>Set up your student profile</p>

      <div style={{ background: "#fff", borderRadius: 20, padding: "28px 24px", width: "100%", maxWidth: 400, boxShadow: "0 8px 32px rgba(0,0,0,0.12)" }}>

        {error && <p style={{ color: "#dc2626", fontSize: 13, marginBottom: 16 }}>{error}</p>}

        {/* Grade Level */}
        <p style={{ fontSize: 14, fontWeight: 500, color: "#064E3B", marginBottom: 10 }}>Grade Level <span style={{ color: "#dc2626" }}>*</span></p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
          {GRADES.map((grade) => (
            <button
              key={grade}
              onClick={() => setGradeLevel(grade)}
              style={{ padding: "8px 14px", borderRadius: 20, border: `1.5px solid ${gradeLevel === grade ? "#064E3B" : "#e5e7eb"}`, background: gradeLevel === grade ? "#064E3B" : "#fff", color: gradeLevel === grade ? "#fff" : "#444", fontSize: 13, cursor: "pointer" }}>
              {grade}
            </button>
          ))}
        </div>

        {/* Subjects */}
        <p style={{ fontSize: 14, fontWeight: 500, color: "#064E3B", marginBottom: 10 }}>Subjects needed <span style={{ color: "#dc2626" }}>*</span></p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
          {SUBJECTS.map((subject) => (
            <button
              key={subject}
              onClick={() => toggleSubject(subject)}
              style={{ padding: "8px 14px", borderRadius: 20, border: `1.5px solid ${subjects.includes(subject) ? "#064E3B" : "#e5e7eb"}`, background: subjects.includes(subject) ? "#064E3B" : "#fff", color: subjects.includes(subject) ? "#fff" : "#444", fontSize: 13, cursor: "pointer" }}>
              {subject}
            </button>
          ))}
        </div>

        {/* Age */}
        <p style={{ fontSize: 14, fontWeight: 500, color: "#064E3B", marginBottom: 8 }}>Age <span style={{ color: "#dc2626" }}>*</span></p>
        <div style={{ display: "flex", alignItems: "center", border: "1px solid #e5e7eb", borderRadius: 10, padding: "12px 16px", marginBottom: 14, gap: 12 }}>
          <span style={{ fontSize: 18 }}>🎂</span>
          <input
            type="number"
            value={age}
            onChange={(e) => { if (e.target.value >= 0) setAge(e.target.value); }}
            onKeyDown={(e) => { if (e.key === "-" || e.key === "e" || e.key === "+") e.preventDefault(); }}
            placeholder="Student age"
            min="5"
            max="25"
            style={{ border: "none", outline: "none", fontSize: 15, width: "100%", color: "#111" }}
          />
        </div>

        {/* School name */}
        <p style={{ fontSize: 14, fontWeight: 500, color: "#064E3B", marginBottom: 8 }}>School Name <span style={{ color: "#dc2626" }}>*</span></p>
        <div style={{ display: "flex", alignItems: "center", border: "1px solid #e5e7eb", borderRadius: 10, padding: "12px 16px", marginBottom: 14, gap: 12 }}>
          <span style={{ fontSize: 18 }}>🏫</span>
          <input
            type="text"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            placeholder="School name"
            style={{ border: "none", outline: "none", fontSize: 15, width: "100%", color: "#111" }}
          />
        </div>

        {/* Parent name */}
        <p style={{ fontSize: 14, fontWeight: 500, color: "#064E3B", marginBottom: 8 }}>Parent / Guardian Name <span style={{ color: "#dc2626" }}>*</span></p>
        <div style={{ display: "flex", alignItems: "center", border: "1px solid #e5e7eb", borderRadius: 10, padding: "12px 16px", marginBottom: 14, gap: 12 }}>
          <span style={{ fontSize: 18 }}>👨‍👩‍👧</span>
          <input
            type="text"
            value={parentName}
            onChange={(e) => setParentName(e.target.value)}
            placeholder="Parent full name"
            style={{ border: "none", outline: "none", fontSize: 15, width: "100%", color: "#111" }}
          />
        </div>

        {/* Parent phone */}
        <p style={{ fontSize: 14, fontWeight: 500, color: "#064E3B", marginBottom: 8 }}>Parent / Guardian Phone <span style={{ color: "#dc2626" }}>*</span></p>
        <div style={{ display: "flex", alignItems: "center", border: "1px solid #e5e7eb", borderRadius: 10, padding: "12px 16px", marginBottom: 14, gap: 12 }}>
          <span style={{ fontSize: 18 }}>📱</span>
          <input
            type="tel"
            value={parentPhone}
            onChange={(e) => setParentPhone(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="Parent phone (09xxxxxxxx)"
            maxLength={10}
            style={{ border: "none", outline: "none", fontSize: 15, width: "100%", color: "#111" }}
          />
        </div>

        {/* Note */}
        <p style={{ fontSize: 14, fontWeight: 500, color: "#064E3B", marginBottom: 8 }}>Note for tutors <span style={{ color: "#888", fontWeight: 400 }}>(optional)</span></p>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. struggling with algebra, need help preparing for exams..."
          rows={3}
          style={{ width: "100%", border: "1px solid #e5e7eb", borderRadius: 10, padding: "12px", fontSize: 14, color: "#111", outline: "none", resize: "none", boxSizing: "border-box", marginBottom: 20 }}
        />

        <button
          onClick={handleSubmit}
          disabled={loading}
          style={{ width: "100%", background: "#064E3B", color: "#fff", border: "none", borderRadius: 10, padding: "14px", fontSize: 16, fontWeight: 500, cursor: "pointer", opacity: loading ? 0.7 : 1 }}>
          {loading ? "Saving..." : "Continue to Find Tutors"}
        </button>
      </div>
    </main>
  );
}