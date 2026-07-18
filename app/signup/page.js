"use client";
import { useState } from "react";
import { supabase } from "../supabaseClient";
import { useRouter } from "next/navigation";

export default function Signup() {
  const [role, setRole] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handlePhoneChange = (e) => {
    const value = e.target.value.replace(/[^0-9]/g, "");
    setPhone(value);
  };

  const handleSignup = async () => {
    if (!role || !fullName || !phone || !password || !confirmPassword) {
      setError("Please fill in all fields and select a role.");
      return;
    }

    const nameParts = fullName.trim().split(" ").filter(Boolean);
    if (nameParts.length < 2) {
      setError("Please enter your full name including your father's name.");
      return;
    }

    const nameRegex = /^[a-zA-ZÀ-ÿ\u1200-\u137F\s]+$/;
    if (!nameRegex.test(fullName.trim())) {
      setError("Name must contain letters only — no numbers or symbols.");
      return;
    }

    if (phone.length !== 10) {
      setError("Phone number must be exactly 10 digits.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("users")
      .insert([{ full_name: fullName.trim(), phone_number: phone, role, password }])
      .select();

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    localStorage.setItem("user_id", data[0].id);

    if (role === "tutor") {
      router.push("/tutor-profile-setup");
    } else {
      await supabase.from("students").insert([{ user_id: data[0].id }]);
      router.push("/student-profile-setup");
    }
  };

  const roleIcon = role === "tutor" ? "👨‍🏫" : role === "student" ? "🎓" : "Y";

  return (
    <main style={{ minHeight:"100vh", background:"#0A2A20", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"24px", overflow:"hidden", position:"relative" }}>

      <style>{`
        @keyframes float1{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-18px) rotate(5deg)}}
        @keyframes float2{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-12px) rotate(-6deg)}}
        @keyframes float3{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-20px) rotate(8deg)}}
        @keyframes twinkle{0%,100%{opacity:0.3;transform:scale(0.8)}50%{opacity:1;transform:scale(1.2)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:translateY(0)}}
        @keyframes drift{0%{transform:translateX(0) translateY(0)}50%{transform:translateX(8px) translateY(-14px)}100%{transform:translateX(0) translateY(0)}}
        @keyframes iconPop{0%{transform:scale(1)}50%{transform:scale(1.2)}100%{transform:scale(1)}}
        .fade-up{animation:fadeUp 0.6s ease forwards;}
        .fade-up-2{animation:fadeUp 0.6s ease 0.15s forwards;opacity:0;}
        .icon-pop{animation:iconPop 0.4s ease;}
      `}</style>

      {/* Blobs */}
      <div style={{ position:"absolute",width:250,height:250,borderRadius:"50%",background:"rgba(255,255,255,0.07)",filter:"blur(35px)",top:-80,left:-60,animation:"drift 9s ease-in-out infinite",pointerEvents:"none" }}/>
      <div style={{ position:"absolute",width:180,height:180,borderRadius:"50%",background:"rgba(217,119,6,0.1)",filter:"blur(28px)",top:80,right:-50,animation:"drift 7s ease-in-out infinite reverse",pointerEvents:"none" }}/>
      <div style={{ position:"absolute",width:160,height:160,borderRadius:"50%",background:"rgba(255,255,255,0.05)",filter:"blur(25px)",bottom:100,left:-30,animation:"drift 11s ease-in-out infinite 2s",pointerEvents:"none" }}/>
      <div style={{ position:"fixed",width:220,height:220,borderRadius:"50%",background:"#10b981",top:-60,right:-60,filter:"blur(60px)",opacity:0.18,pointerEvents:"none" }}/>
      <div style={{ position:"fixed",width:170,height:170,borderRadius:"50%",background:"#C9A25A",bottom:-60,left:-60,filter:"blur(60px)",opacity:0.16,pointerEvents:"none" }}/>

      {/* Floating elements */}
      <div style={{ position:"absolute",top:"8%",left:"5%",animation:"float1 5s ease-in-out infinite",opacity:0.2,pointerEvents:"none" }}>
        <svg width="36" height="44" viewBox="0 0 36 44" fill="none">
          <rect x="4" y="2" width="28" height="40" rx="4" fill="#F5ECD7"/>
          <rect x="4" y="2" width="6" height="40" rx="2" fill="#c0d4ba"/>
          <line x1="12" y1="12" x2="28" y2="12" stroke="#064E3B" strokeWidth="1.5"/>
          <line x1="12" y1="18" x2="28" y2="18" stroke="#064E3B" strokeWidth="1.5"/>
          <line x1="12" y1="24" x2="22" y2="24" stroke="#064E3B" strokeWidth="1.5"/>
        </svg>
      </div>
      <div style={{ position:"absolute",top:"10%",right:"5%",animation:"float2 4s ease-in-out infinite 1s",opacity:0.25,pointerEvents:"none" }}>
        <svg width="12" height="48" viewBox="0 0 12 48">
          <rect x="2" y="4" width="8" height="36" rx="2" fill="#D97706"/>
          <polygon points="2,40 10,40 6,48" fill="#F5ECD7"/>
          <rect x="2" y="4" width="8" height="6" rx="1" fill="#c0d4ba"/>
        </svg>
      </div>
      <div style={{ position:"absolute",top:"35%",left:"3%",animation:"float3 6s ease-in-out infinite 0.5s",opacity:0.18,pointerEvents:"none" }}>
        <svg width="44" height="32" viewBox="0 0 44 32">
          <path d="M22 4 Q10 2 2 8 L2 28 Q10 22 22 24 Z" fill="#F5ECD7"/>
          <path d="M22 4 Q34 2 42 8 L42 28 Q34 22 22 24 Z" fill="#c0d4ba"/>
          <line x1="22" y1="4" x2="22" y2="24" stroke="#064E3B" strokeWidth="1.5"/>
        </svg>
      </div>
      {["6%,55%","92%,30%","88%,70%","50%,6%"].map((pos,i) => (
        <div key={i} style={{ position:"absolute",top:pos.split(",")[1],left:pos.split(",")[0],animation:`twinkle ${2+i*0.4}s ease-in-out infinite ${i*0.5}s`,fontSize:i%2===0?14:10,color:i%3===0?"#D97706":"rgba(255,255,255,0.6)",pointerEvents:"none" }}>★</div>
      ))}

      {/* Logo */}
      <div className="fade-up" style={{ marginBottom:16 }}>
        <div key={role} className="icon-pop" style={{ width:90,height:90,borderRadius:"50%",background:"rgba(255,255,255,0.15)",backdropFilter:"blur(10px)",border:"2px solid rgba(255,255,255,0.3)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:role?"40px":"32px",transition:"all 0.3s ease" }}>
          {role === "tutor" ? "👨‍🏫" : role === "student" ? "🎓" : (
            <svg viewBox="0 0 60 40" width="44" height="30">
              <polygon points="30,4 56,18 30,22 4,18" fill="#F5ECD7"/>
              <rect x="22" y="20" width="16" height="6" rx="2" fill="#F5ECD7"/>
              <rect x="28" y="26" width="4" height="10" rx="2" fill="#F5ECD7"/>
              <line x1="54" y1="18" x2="54" y2="30" stroke="#D97706" strokeWidth="2"/>
              <circle cx="54" cy="32" r="3" fill="#D97706"/>
            </svg>
          )}
        </div>
      </div>

      <h1 className="fade-up" style={{ color:"#fff",fontSize:26,fontWeight:700,margin:"0 0 4px",textAlign:"center" }}>የኔTutor</h1>
      <p className="fade-up" style={{ color:"rgba(255,255,255,0.75)",fontSize:13,margin:"0 0 24px" }}>Create your account</p>

      {/* Card */}
      <div className="fade-up-2" style={{ background:"linear-gradient(160deg, #0a3d2c 0%, #06231a 100%)",borderRadius:28,padding:"26px 24px",width:"100%",maxWidth:420,boxShadow:"0 30px 80px rgba(0,0,0,0.5)",position:"relative",overflow:"hidden" }}>
        <div style={{ position:"absolute",width:170,height:170,borderRadius:"50%",background:"#10b981",top:-50,left:-50,filter:"blur(50px)",opacity:0.25,pointerEvents:"none" }}/>
        <div style={{ position:"absolute",width:140,height:140,borderRadius:"50%",background:"#C9A25A",bottom:-40,right:-40,filter:"blur(50px)",opacity:0.2,pointerEvents:"none" }}/>

        <div style={{ position:"relative" }}>
        {error && <div style={{ color:"#FCA5A5",fontSize:13,marginBottom:16,background:"rgba(239,68,68,0.18)",border:"1px solid rgba(252,165,165,0.4)",padding:"10px 14px",borderRadius:10 }}>{error}</div>}

        {/* Role selector */}
        <p style={{ fontSize:11,color:"rgba(255,255,255,0.65)",marginBottom:10,textTransform:"uppercase",letterSpacing:0.5,fontWeight:600 }}>I am a:</p>
        <div style={{ display:"flex",gap:10,marginBottom:20 }}>
          <button onClick={() => setRole("student")} style={{ flex:1,padding:"11px",borderRadius:10,border:`1.5px solid ${role==="student"?"#C9A25A":"rgba(255,255,255,0.2)"}`,background:role==="student"?"#C9A25A":"rgba(255,255,255,0.08)",color:"#fff",fontSize:14,fontWeight:600,cursor:"pointer",transition:"all 0.2s ease" }}>
            🎓 Student
          </button>
          <button onClick={() => setRole("tutor")} style={{ flex:1,padding:"11px",borderRadius:10,border:`1.5px solid ${role==="tutor"?"#C9A25A":"rgba(255,255,255,0.2)"}`,background:role==="tutor"?"#C9A25A":"rgba(255,255,255,0.08)",color:"#fff",fontSize:14,fontWeight:600,cursor:"pointer",transition:"all 0.2s ease" }}>
            👨‍🏫 Tutor
          </button>
        </div>

        {/* Full name */}
        <div style={{ display:"flex",alignItems:"center",border:"1px solid rgba(255,255,255,0.15)",borderRadius:10,padding:"12px 16px",marginBottom:14,gap:12,background:"rgba(255,255,255,0.92)" }}>
          <span style={{ fontSize:18 }}>👤</span>
          <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Full name (including father's name)" style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#064E3B",fontWeight:600,background:"transparent" }}/>
        </div>

        {/* Phone */}
        <div style={{ display:"flex",alignItems:"center",border:"1px solid rgba(255,255,255,0.15)",borderRadius:10,padding:"12px 16px",marginBottom:14,gap:12,background:"rgba(255,255,255,0.92)" }}>
          <span style={{ fontSize:18 }}>📱</span>
          <input type="tel" value={phone} onChange={handlePhoneChange} placeholder="Phone number (09xxxxxxxx)" maxLength={10} style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#064E3B",fontWeight:600,background:"transparent" }}/>
        </div>

        {/* Password */}
        <div style={{ display:"flex",alignItems:"center",border:"1px solid rgba(255,255,255,0.15)",borderRadius:10,padding:"12px 16px",marginBottom:14,gap:12,background:"rgba(255,255,255,0.92)" }}>
          <span style={{ fontSize:18 }}>🔒</span>
          <input type={showPassword?"text":"password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Create a password" style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#064E3B",fontWeight:600,background:"transparent" }}/>
          <button onClick={() => setShowPassword(!showPassword)} style={{ background:"none",border:"none",cursor:"pointer",fontSize:18,padding:0 }}>
            {showPassword ? "🙈" : "👁️"}
          </button>
        </div>

        {/* Confirm password */}
        <div style={{ display:"flex",alignItems:"center",border:`1px solid ${confirmPassword && confirmPassword !== password ? "#fca5a5" : "rgba(255,255,255,0.15)"}`,borderRadius:10,padding:"12px 16px",marginBottom:22,gap:12,background:"rgba(255,255,255,0.92)" }}>
          <span style={{ fontSize:18 }}>🔒</span>
          <input type={showConfirm?"text":"password"} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Confirm your password" style={{ border:"none",outline:"none",fontSize:15,width:"100%",color:"#064E3B",fontWeight:600,background:"transparent" }}/>
          <button onClick={() => setShowConfirm(!showConfirm)} style={{ background:"none",border:"none",cursor:"pointer",fontSize:18,padding:0 }}>
            {showConfirm ? "🙈" : "👁️"}
          </button>
        </div>
        {confirmPassword && confirmPassword !== password && (
          <p style={{ fontSize:12,color:"#FCA5A5",margin:"-16px 0 16px" }}>Passwords do not match</p>
        )}

        <button onClick={handleSignup} disabled={loading} style={{ width:"100%",background:"#C9A25A",color:"#fff",border:"none",borderRadius:14,padding:"15px",fontSize:16,fontWeight:700,cursor:"pointer",opacity:loading?0.7:1,transition:"opacity 0.2s",boxShadow:"0 4px 14px rgba(217,119,6,0.4)" }}>
          {loading ? "Creating Account..." : "Create Account"}
        </button>

        <p style={{ textAlign:"center",color:"rgba(255,255,255,0.55)",fontSize:13,marginTop:18 }}>
          Already have an account?{" "}
          <a href="/login" style={{ color:"#F5ECD7",fontWeight:700 }}>Login</a>
        </p>
        </div>
      </div>
    </main>
  );
}