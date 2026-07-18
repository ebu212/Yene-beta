"use client";
import { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";

export default function AdminPage() {
  const [authorized, setAuthorized] = useState(null);
  const [pendingTutors, setPendingTutors] = useState([]);
  const [topUpRequests, setTopUpRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const check = async () => {
      const userId = localStorage.getItem("user_id");
      if (!userId) { setAuthorized(false); setLoading(false); return; }
      const { data } = await supabase.from("users").select("is_admin").eq("id", userId).single();
      setAuthorized(!!data?.is_admin);
      if (data?.is_admin) { fetchPending(); fetchTopUps(); }
      else setLoading(false);
    };
    check();
  }, []);

  const fetchPending = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("tutor_profiles")
      .select("*, users(full_name, phone_number)")
      .eq("verification_requested", true)
      .eq("verified", false);
    setPendingTutors(data || []);
    setLoading(false);
  };
   const fetchTopUps = async () => {
    const { data } = await supabase
      .from("wallet_topup_requests")
      .select("*, tutor_profiles(wallet_balance, users(full_name, phone_number))")
      .eq("status", "pending")
      .order("created_at", { ascending: true });
    setTopUpRequests(data || []);
  };

  const approveTopUp = async (req) => {
    const newBalance = (req.tutor_profiles?.wallet_balance ?? 0) + req.amount;
    await supabase.from("tutor_profiles").update({ wallet_balance: newBalance }).eq("id", req.tutor_id);
    await supabase.from("wallet_topup_requests").update({ status: "approved" }).eq("id", req.id);
    await supabase.from("notifications").insert([{
      user_id: req.tutor_profiles?.user_id,
      type: "topup_approved",
      title: "Wallet topped up! 💰",
      body: `${req.amount.toLocaleString()} ETB has been added to your wallet.`,
    }]);
    setTopUpRequests(prev => prev.filter(r => r.id !== req.id));
  };

  const rejectTopUp = async (req) => {
    await supabase.from("wallet_topup_requests").update({ status: "rejected" }).eq("id", req.id);
    setTopUpRequests(prev => prev.filter(r => r.id !== req.id));
  };

  const approve = async (id) => {
    const tutor = pendingTutors.find(t => t.id === id);
    await supabase.from("tutor_profiles").update({ verified: true }).eq("id", id);
    if (tutor?.user_id) {
      await supabase.from("notifications").insert([{
        user_id: tutor.user_id,
        type: "verification_approved",
        title: "You're verified! 🛡️",
        body: "Your profile now shows a verified badge to students.",
      }]);
    }
    setPendingTutors(prev => prev.filter(t => t.id !== id));
  };

  const reject = async (id) => {
    const tutor = pendingTutors.find(t => t.id === id);
    await supabase.from("tutor_profiles").update({ verification_requested: false }).eq("id", id);
    if (tutor?.user_id) {
      await supabase.from("notifications").insert([{
        user_id: tutor.user_id,
        type: "verification_rejected",
        title: "Verification not approved",
        body: "Your request wasn't approved this time. You can update your profile and request again.",
      }]);
    }
    setPendingTutors(prev => prev.filter(t => t.id !== id));
  };

  if (loading) return <main style={{ padding: 40, textAlign: "center", color: "#888" }}>Loading…</main>;
  if (!authorized) return <main style={{ padding: 40, textAlign: "center", color: "#dc2626" }}>Not authorized.</main>;

  return (
    <main style={{ minHeight: "100vh", background: "#F5ECD7", padding: "24px 20px" }}>
      <h1 style={{ color: "#064E3B", fontSize: 22, fontWeight: 700, marginBottom: 20 }}>
        Pending Verifications ({pendingTutors.length})
      </h1>
      {pendingTutors.length === 0 && <p style={{ color: "#888" }}>No pending requests.</p>}
      {pendingTutors.map(t => (
        <div key={t.id} style={{ background: "#fff", borderRadius: 14, padding: 18, marginBottom: 12, boxShadow: "0 2px 10px rgba(0,0,0,0.06)" }}>
          <p style={{ fontWeight: 700, fontSize: 15, color: "#064E3B", margin: "0 0 4px" }}>{t.users?.full_name}</p>
          <p style={{ fontSize: 13, color: "#888", margin: "0 0 4px" }}>{t.users?.phone_number}</p>
          <p style={{ fontSize: 13, color: "#555", margin: "0 0 4px" }}>{t.subjects?.join(", ")} · {t.hourly_rate} ETB/hr</p>
          <p style={{ fontSize: 13, color: "#555", margin: "0 0 12px" }}>{t.bio}</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => approve(t.id)} style={{ flex: 1, background: "#064E3B", color: "#fff", border: "none", borderRadius: 10, padding: 10, fontWeight: 600, cursor: "pointer" }}>✅ Approve</button>
            <button onClick={() => reject(t.id)} style={{ flex: 1, background: "#fff", color: "#dc2626", border: "1.5px solid #fecaca", borderRadius: 10, padding: 10, fontWeight: 600, cursor: "pointer" }}>✕ Reject</button>
          </div>
        </div>
      ))}

      <h1 style={{ color: "#064E3B", fontSize: 22, fontWeight: 700, margin: "32px 0 20px" }}>
        Wallet Top-Up Requests ({topUpRequests.length})
      </h1>
      {topUpRequests.length === 0 && <p style={{ color: "#888" }}>No pending requests.</p>}
      {topUpRequests.map(req => (
        <div key={req.id} style={{ background: "#fff", borderRadius: 14, padding: 18, marginBottom: 12, boxShadow: "0 2px 10px rgba(0,0,0,0.06)" }}>
          <p style={{ fontWeight: 700, fontSize: 15, color: "#064E3B", margin: "0 0 4px" }}>{req.tutor_profiles?.users?.full_name}</p>
          <p style={{ fontSize: 13, color: "#888", margin: "0 0 4px" }}>{req.tutor_profiles?.users?.phone_number}</p>
          <p style={{ fontSize: 14, fontWeight: 700, color: "#D97706", margin: "0 0 4px" }}>{req.amount.toLocaleString()} ETB · {req.provider === "telebirr" ? "Telebirr" : "CBE Birr"}</p>
          <p style={{ fontSize: 13, color: "#555", margin: "0 0 12px" }}>Ref: {req.reference_note}</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => approveTopUp(req)} style={{ flex: 1, background: "#064E3B", color: "#fff", border: "none", borderRadius: 10, padding: 10, fontWeight: 600, cursor: "pointer" }}>✅ Approve & Credit</button>
            <button onClick={() => rejectTopUp(req)} style={{ flex: 1, background: "#fff", color: "#dc2626", border: "1.5px solid #fecaca", borderRadius: 10, padding: 10, fontWeight: 600, cursor: "pointer" }}>✕ Reject</button>
          </div>
        </div>
      ))}
    </main>
  );
}