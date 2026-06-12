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
    <main className="min-h-screen bg-[#f5ecd7] py-8 px-4">
      <div className="max-w-lg mx-auto">
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h1 className="text-2xl font-bold text-[#064E3B] mb-2">Rate Your Session</h1>
          {booking && (
            <p className="text-gray-600">with <span className="font-medium text-gray-800">{booking.tutor_profiles?.users?.full_name}</span></p>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          {error && <p className="text-red-500 mb-4">{error}</p>}

          <div className="mb-6">
            <label className="block text-gray-700 font-medium mb-3">How was your session?</label>
            <div className="flex gap-3 justify-center">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setScore(star)}
                  className={`text-4xl transition-transform hover:scale-110 ${score >= star ? "text-yellow-400" : "text-gray-300"}`}>
                  ★
                </button>
              ))}
            </div>
            {score > 0 && (
              <p className="text-center text-gray-500 text-sm mt-2">
                {score === 1 ? "Poor" : score === 2 ? "Fair" : score === 3 ? "Good" : score === 4 ? "Very Good" : "Excellent"}
              </p>
            )}
          </div>

          <div className="mb-6">
            <label className="block text-gray-700 font-medium mb-2">Feedback (optional)</label>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Tell others about your experience..."
              rows={4}
              className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:border-[#064E3B] text-gray-900"
            />
          </div>

          <button
            onClick={handleRating}
            disabled={loading}
            className="w-full bg-[#064E3B] text-white py-3 rounded-lg font-medium hover:bg-[#043D2E] disabled:opacity-50">
            {loading ? "Submitting..." : "Submit Rating"}
          </button>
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