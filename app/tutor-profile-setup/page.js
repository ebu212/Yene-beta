"use client";
import { useState } from "react";
import { supabase } from "../supabaseClient";
import { useRouter } from "next/navigation";

const SUBJECTS = ["Math", "English", "Physics", "Chemistry", "Biology", "History", "Geography"];
const GRADES = ["Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6", "Grade 7", "Grade 8", "Grade 9", "Grade 10", "Grade 11", "Grade 12"];

export default function TutorProfileSetup() {
  const [subjects, setSubjects] = useState([]);
  const [grades, setGrades] = useState([]);
  const [bio, setBio] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const toggleItem = (item, list, setList) => {
    if (list.includes(item)) {
      setList(list.filter((i) => i !== item));
    } else {
      setList([...list, item]);
    }
  };

 const handleSubmit = async () => {
    if (!subjects.length || !grades.length || !bio || !hourlyRate) {
      setError("Please fill in all fields.");
      return;
    }
      if (bio.trim().length < 50) {
      setError("Bio must be at least 50 characters. Tell students more about yourself.");
      return;
    }

    if (hourlyRate <= 0) {
      setError("Please enter a valid hourly rate.");
      return;
    }
    
    setLoading(true);
    setError("");

    const userId = localStorage.getItem("user_id");
    console.log("User ID:", userId);

    const { data, error } = await supabase
      .from("tutor_profiles")
      .insert([{
        user_id: userId,
        subjects,
        grade_levels: grades,
        bio,
        hourly_rate: parseFloat(hourlyRate),
      }])
      .select();

    console.log("Data:", data);
    console.log("Error:", error);

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/tutor-dashboard");
  };

    
  return (
    <main className="min-h-screen bg-[#f5ecd7] py-8 px-4">
      <div className="bg-white p-8 rounded-xl shadow-md w-full max-w-lg mx-auto">
        <h1 className="text-2xl font-bold text-[#064E3B] mb-6">Set Up Your Profile</h1>

        {error && <p className="text-red-500 mb-4">{error}</p>}

        <div className="mb-6">
          <label className="block text-gray-700 font-medium mb-2">Subjects you teach:</label>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((subject) => (
              <button
                key={subject}
                onClick={() => toggleItem(subject, subjects, setSubjects)}
                className={`px-4 py-2 rounded-full border text-sm ${subjects.includes(subject) ? "bg-[#064E3B] text-white" : "border-[#064E3B] text-[#064E3B]"}`}>
                {subject}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-gray-700 font-medium mb-2">Grade levels you teach:</label>
          <div className="flex flex-wrap gap-2">
            {GRADES.map((grade) => (
              <button
                key={grade}
                onClick={() => toggleItem(grade, grades, setGrades)}
                className={`px-4 py-2 rounded-full border text-sm ${grades.includes(grade) ? "bg-[#064E3B] text-white" : "border-[#064E3B] text-[#064E3B]"}`}>
                {grade}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-gray-700 font-medium mb-2">Hourly Rate (ETB)</label>
          <input
               type="number"
               value={hourlyRate}
               onChange={(e) => {
             const value = e.target.value;
                if (value >= 0) setHourlyRate(value);
                 }}
            onKeyDown={(e) => {
               if (e.key === "-" || e.key === "e" || e.key === "+") {
            e.preventDefault();
              }
            }}
            placeholder="e.g. 200"
              min="0"
         className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:border-[#064E3B] text-gray-900"
        />
        </div>

        <div className="mb-6">
          <label className="block text-gray-700 font-medium mb-2">Bio</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell students about yourself, your experience and teaching style..."
            rows={4}
            className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:border-[#064E3B] text-gray-900"
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full bg-[#064E3B] text-white py-3 rounded-lg font-medium hover:bg-[#043D2E] disabled:opacity-50">
          {loading ? "Saving..." : "Save Profile"}
        </button>
      </div>
    </main>
  );
}