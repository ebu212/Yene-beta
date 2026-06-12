"use client";
import { useState } from "react";
import { supabase } from "../supabaseClient";
import { useRouter } from "next/navigation";

export default function Login() {
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const [password, setPassword] = useState("");

  const handleLogin = async () => {
    if (phone.length !== 10) {
      setError("Please enter a valid 10 digit phone number.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("phone_number", phone)
      .single();

    if (error || !data) {
      setError("No account found with this phone number.");
      setLoading(false);
      return;
    }

    if (data.password !== password) {
      setError("Incorrect password.");
      setLoading(false);
      return;
    }

    localStorage.setItem("user_id", data.id);
    localStorage.setItem("user_role", data.role);

    if (data.role === "tutor") {
      router.push("/tutor-dashboard");
    } else {
      router.push("/student-dashboard");
    }
  };

  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(160deg, #0a6648 0%, #c8d9c2 100%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px" }}>

      {/* Logo circle */}
      <div style={{ width: 90, height: 90, borderRadius: "50%", background: "#064E3B", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, border: "4px solid rgba(255,255,255,0.2)" }}>
        <span style={{ fontSize: 32, color: "#F5ECD7", fontWeight: 600 }}>Y</span>
      </div>

      <h1 style={{ color: "#fff", fontSize: 26, fontWeight: 600, margin: "0 0 4px" }}>የኔTutor</h1>
      <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: "0 0 28px" }}>Find your perfect tutor</p>

      {/* Floating card */}
      <div style={{ background: "#fff", borderRadius: 20, padding: "28px 24px", width: "100%", maxWidth: 400, boxShadow: "0 8px 32px rgba(0,0,0,0.12)" }}>

        {error && <p style={{ color: "#dc2626", fontSize: 13, marginBottom: 16 }}>{error}</p>}

        <div style={{ display: "flex", alignItems: "center", border: "1px solid #e5e7eb", borderRadius: 10, padding: "12px 16px", marginBottom: 16, gap: 12 }}>
          <span style={{ fontSize: 18 }}>📱</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="Phone number"
            maxLength={10}
            style={{ border: "none", outline: "none", fontSize: 15, width: "100%", color: "#111" }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", border: "1px solid #e5e7eb", borderRadius: 10, padding: "12px 16px", marginBottom: 16, gap: 12 }}>
          <span style={{ fontSize: 18 }}>🔒</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            style={{ border: "none", outline: "none", fontSize: 15, width: "100%", color: "#111" }}
          />
        </div>

        <button
          onClick={handleLogin}
          disabled={loading}
          style={{ width: "100%", background: "#064E3B", color: "#fff", border: "none", borderRadius: 10, padding: "14px", fontSize: 16, fontWeight: 500, cursor: "pointer", opacity: loading ? 0.7 : 1 }}>
          {loading ? "Logging in..." : "Login"}
        </button>

        <p style={{ textAlign: "center", color: "#888", fontSize: 13, marginTop: 16 }}>
          Don't have an account?{" "}
          <a href="/signup" style={{ color: "#064E3B", fontWeight: 500 }}>Sign up</a>
        </p>
      </div>
    </main>
  );
}