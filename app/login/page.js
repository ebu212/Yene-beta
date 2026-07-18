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
    <main style={{ minHeight: "100vh", background: "#0A2A20", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px", position: "relative", overflow: "hidden" }}>
      <style>{`
        @keyframes twinkle{0%,100%{opacity:0.15}50%{opacity:0.5}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
        .fade-up{animation:fadeUp 0.5s ease both;}
      `}</style>
      <div style={{ position:"fixed",width:220,height:220,borderRadius:"50%",background:"#10b981",top:-60,left:-60,filter:"blur(60px)",opacity:0.22,pointerEvents:"none" }}/>
      <div style={{ position:"fixed",width:170,height:170,borderRadius:"50%",background:"#C9A25A",bottom:-60,right:-60,filter:"blur(60px)",opacity:0.2,pointerEvents:"none" }}/>
      {["8%,20%","90%,70%","50%,5%"].map((pos,i)=>(
        <div key={i} style={{ position:"fixed",top:pos.split(",")[1],left:pos.split(",")[0],animation:`twinkle ${2+i*0.5}s ease-in-out infinite ${i*0.4}s`,fontSize:i%2===0?14:10,color:i%3===0?"#D97706":"rgba(255,255,255,0.5)",pointerEvents:"none" }}>★</div>
      ))}

      {/* Logo circle */}
      <div className="fade-up" style={{ width: 90, height: 90, borderRadius: "50%", background: "rgba(255,255,255,0.12)", backdropFilter:"blur(10px)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, border: "1px solid rgba(255,255,255,0.25)", position:"relative" }}>
        <span style={{ fontSize: 32, color: "#F5ECD7", fontWeight: 600 }}>Y</span>
      </div>

      <h1 className="fade-up" style={{ color: "#fff", fontSize: 26, fontWeight: 700, margin: "0 0 4px", position:"relative" }}>የኔTutor</h1>
      <p className="fade-up" style={{ color: "rgba(255,255,255,0.6)", fontSize: 13, margin: "0 0 28px", position:"relative" }}>Find your perfect tutor</p>

      {/* Outer glass card */}
      <div className="fade-up" style={{ background: "linear-gradient(160deg, #0a3d2c 0%, #06231a 100%)", borderRadius: 28, padding: "26px 24px", width: "100%", maxWidth: 420, boxShadow: "0 30px 80px rgba(0,0,0,0.5)", position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute",width:170,height:170,borderRadius:"50%",background:"#10b981",top:-50,left:-50,filter:"blur(50px)",opacity:0.25,pointerEvents:"none" }}/>
        <div style={{ position:"absolute",width:140,height:140,borderRadius:"50%",background:"#C9A25A",bottom:-40,right:-40,filter:"blur(50px)",opacity:0.2,pointerEvents:"none" }}/>

        <div style={{ position:"relative" }}>
        {error && <div style={{ background:"rgba(239,68,68,0.18)",border:"1px solid rgba(252,165,165,0.4)",borderRadius:10,padding:"10px 14px",marginBottom:16,color:"#FCA5A5",fontSize:13 }}>{error}</div>}

        <p style={{ fontSize:11,color:"rgba(255,255,255,0.65)",margin:"0 0 6px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Phone Number</p>
        <div style={{ display: "flex", alignItems: "center", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 10, padding: "12px 16px", marginBottom: 16, gap: 12, background:"rgba(255,255,255,0.92)" }}>
          <span style={{ fontSize: 18 }}>📱</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="Phone number"
            maxLength={10}
            style={{ border: "none", outline: "none", fontSize: 15, width: "100%", color: "#064E3B", fontWeight:600, background:"transparent" }}
          />
        </div>

        <p style={{ fontSize:11,color:"rgba(255,255,255,0.65)",margin:"0 0 6px",textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>Password</p>
        <div style={{ display: "flex", alignItems: "center", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 10, padding: "12px 16px", marginBottom: 22, gap: 12, background:"rgba(255,255,255,0.92)" }}>
          <span style={{ fontSize: 18 }}>🔒</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            style={{ border: "none", outline: "none", fontSize: 15, width: "100%", color: "#064E3B", fontWeight:600, background:"transparent" }}
          />
        </div>

        <button
          onClick={handleLogin}
          disabled={loading}
          style={{ width: "100%", background: "#C9A25A", color: "#fff", border: "none", borderRadius: 14, padding: "15px", fontSize: 16, fontWeight: 700, cursor: "pointer", opacity: loading ? 0.7 : 1, boxShadow:"0 4px 14px rgba(217,119,6,0.4)" }}>
          {loading ? "Logging in..." : "Login"}
        </button>

        <p style={{ textAlign: "center", color: "rgba(255,255,255,0.55)", fontSize: 13, marginTop: 18 }}>
          Don't have an account?{" "}
          <a href="/signup" style={{ color: "#F5ECD7", fontWeight: 700 }}>Sign up</a>
        </p>
        </div>
      </div>
    </main>
  );
}