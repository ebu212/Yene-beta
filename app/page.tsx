"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const slides = [
  {
    icon: "🎓",
    title: "Your tutor is waiting",
    sub: "Find verified tutors for Grade 1–12 across Ethiopia — fast, easy, and trusted.",
  },
  {
    icon: "📚",
    title: "Book in minutes",
    sub: "Browse profiles, check ratings and availability, then confirm your session instantly.",
  },
  {
    icon: "⭐",
    title: "Start today — it's free",
    sub: "No agency fees. No waiting. Sign up and connect with trusted tutors near you.",
  },
];

export default function Home() {
  const [cur, setCur] = useState(0);
  const router = useRouter();

  const next = () => {
    if (cur < slides.length - 1) {
      setCur(cur + 1);
    } else {
      router.push("/signup");
    }
  };

  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(160deg,#0d7a52,#064E3B,#043D2E,#0a6648)", backgroundSize: "300% 300%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", overflow: "hidden", position: "relative" }}>

      <style>{`
        @keyframes float1{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-18px) rotate(5deg)}}
        @keyframes float2{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-12px) rotate(-6deg)}}
        @keyframes float3{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-20px) rotate(8deg)}}
        @keyframes float4{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-10px) rotate(-4deg)}}
        @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
        @keyframes slideIn{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @keyframes twinkle{0%,100%{opacity:0.3;transform:scale(0.8)}50%{opacity:1;transform:scale(1.2)}}
        @keyframes drift{0%{transform:translateX(0) translateY(0)}25%{transform:translateX(8px) translateY(-8px)}50%{transform:translateX(0) translateY(-14px)}75%{transform:translateX(-8px) translateY(-6px)}100%{transform:translateX(0) translateY(0)}}
        @keyframes gradientShift{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
      `}</style>

      {/* Blobs */}
      <div style={{ position:"absolute",width:320,height:320,borderRadius:"50%",background:"rgba(255,255,255,0.06)",filter:"blur(40px)",top:-100,left:-80,animation:"drift 9s ease-in-out infinite" }}/>
      <div style={{ position:"absolute",width:200,height:200,borderRadius:"50%",background:"rgba(217,119,6,0.13)",filter:"blur(30px)",top:80,right:-60,animation:"drift 7s ease-in-out infinite reverse" }}/>
      <div style={{ position:"absolute",width:180,height:180,borderRadius:"50%",background:"rgba(255,255,255,0.05)",filter:"blur(28px)",bottom:200,left:-40,animation:"drift 11s ease-in-out infinite 2s" }}/>

      {/* Floating elements */}
      <div style={{ position:"absolute",top:"8%",left:"6%",animation:"float1 5s ease-in-out infinite",opacity:0.25 }}>
        <svg width="36" height="44" viewBox="0 0 36 44" fill="none">
          <rect x="4" y="2" width="28" height="40" rx="4" fill="#F5ECD7"/>
          <rect x="4" y="2" width="6" height="40" rx="2" fill="#c0d4ba"/>
          <line x1="12" y1="12" x2="28" y2="12" stroke="#064E3B" strokeWidth="1.5"/>
          <line x1="12" y1="18" x2="28" y2="18" stroke="#064E3B" strokeWidth="1.5"/>
          <line x1="12" y1="24" x2="22" y2="24" stroke="#064E3B" strokeWidth="1.5"/>
        </svg>
      </div>

      <div style={{ position:"absolute",top:"12%",right:"6%",animation:"float2 4s ease-in-out infinite 1s",opacity:0.3 }}>
        <svg width="12" height="48" viewBox="0 0 12 48">
          <rect x="2" y="4" width="8" height="36" rx="2" fill="#D97706"/>
          <polygon points="2,40 10,40 6,48" fill="#F5ECD7"/>
          <rect x="2" y="4" width="8" height="6" rx="1" fill="#c0d4ba"/>
        </svg>
      </div>

      <div style={{ position:"absolute",top:"6%",left:"50%",animation:"float1 6s ease-in-out infinite 1s",opacity:0.15 }}>
        <svg width="60" height="40" viewBox="0 0 60 40">
          <polygon points="30,4 56,18 30,22 4,18" fill="#F5ECD7"/>
          <rect x="22" y="20" width="16" height="6" rx="2" fill="#F5ECD7"/>
          <rect x="28" y="26" width="4" height="10" rx="2" fill="#F5ECD7"/>
          <line x1="54" y1="18" x2="54" y2="30" stroke="#D97706" strokeWidth="2"/>
          <circle cx="54" cy="32" r="3" fill="#D97706"/>
        </svg>
      </div>

      <div style={{ position:"absolute",top:"25%",left:"4%",animation:"float3 6s ease-in-out infinite 0.5s",opacity:0.2 }}>
        <svg width="14" height="60" viewBox="0 0 14 60">
          <rect x="1" y="1" width="12" height="58" rx="2" fill="#F5ECD7"/>
          <line x1="1" y1="10" x2="6" y2="10" stroke="#064E3B" strokeWidth="1"/>
          <line x1="1" y1="20" x2="8" y2="20" stroke="#064E3B" strokeWidth="1"/>
          <line x1="1" y1="30" x2="6" y2="30" stroke="#064E3B" strokeWidth="1"/>
          <line x1="1" y1="40" x2="8" y2="40" stroke="#064E3B" strokeWidth="1"/>
          <line x1="1" y1="50" x2="6" y2="50" stroke="#064E3B" strokeWidth="1"/>
        </svg>
      </div>

      <div style={{ position:"absolute",top:"28%",right:"4%",animation:"float4 7s ease-in-out infinite 2s",opacity:0.2 }}>
        <svg width="44" height="32" viewBox="0 0 44 32">
          <path d="M22 4 Q10 2 2 8 L2 28 Q10 22 22 24 Z" fill="#F5ECD7"/>
          <path d="M22 4 Q34 2 42 8 L42 28 Q34 22 22 24 Z" fill="#c0d4ba"/>
          <line x1="22" y1="4" x2="22" y2="24" stroke="#064E3B" strokeWidth="1.5"/>
        </svg>
      </div>

      {/* Twinkling stars */}
      {["6%,14%","12%,72%","88%,20%","80%,65%","50%,8%"].map((pos, i) => (
        <div key={i} style={{ position:"absolute", top:pos.split(",")[1], left:pos.split(",")[0], animation:`twinkle ${2+i*0.4}s ease-in-out infinite ${i*0.5}s`, opacity:0.4, fontSize:i%2===0?14:10, color:i%3===0?"#D97706":"#fff" }}>★</div>
      ))}

      {/* Skip */}
      <div onClick={() => router.push("/signup")} style={{ position:"absolute",top:20,right:24,color:"rgba(255,255,255,0.5)",fontSize:15,cursor:"pointer",zIndex:10 }}>Skip</div>

      {/* Main icon */}
      <div style={{ flex:1,display:"flex",alignItems:"center",justifyContent:"center",paddingTop:60 }}>
        <div style={{ position:"relative",width:160,height:160 }}>
          <div style={{ position:"absolute",inset:-22,borderRadius:"50%",border:"1px dashed rgba(255,255,255,0.12)",animation:"spin 15s linear infinite" }}/>
          <div style={{ position:"absolute",inset:-11,borderRadius:"50%",border:"1px solid rgba(255,255,255,0.08)",animation:"spin 10s linear infinite reverse" }}/>
          <div style={{ width:160,height:160,borderRadius:"50%",background:"rgba(255,255,255,0.1)",backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)",border:"1.5px solid rgba(255,255,255,0.25)",display:"flex",alignItems:"center",justifyContent:"center",animation:"pulse 3s ease-in-out infinite",boxShadow:"0 8px 32px rgba(0,0,0,0.2),inset 0 1px 0 rgba(255,255,255,0.3)" }}>
            <span style={{ fontSize:70,transition:"all 0.4s ease" }}>{slides[cur].icon}</span>
          </div>
        </div>
      </div>

      {/* Glass card */}
      <div style={{ width:"100%",maxWidth:480,background:"rgba(255,255,255,0.1)",backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",borderTop:"1px solid rgba(255,255,255,0.2)",borderRadius:"28px 28px 0 0",padding:"28px 24px 48px",boxShadow:"inset 0 1px 0 rgba(255,255,255,0.2)" }}>

        <div key={cur} style={{ animation:"slideIn 0.4s ease" }}>
          <h2 style={{ fontSize:22,fontWeight:700,color:"#fff",margin:"0 0 8px",lineHeight:1.3 }}>{slides[cur].title}</h2>
          <p style={{ fontSize:14,color:"rgba(255,255,255,0.65)",margin:"0 0 22px",lineHeight:1.6 }}>{slides[cur].sub}</p>
        </div>

        {/* Dots */}
        <div style={{ display:"flex",gap:7,marginBottom:20 }}>
          {slides.map((_,i) => (
            <div key={i} onClick={() => setCur(i)} style={{ height:6,borderRadius:3,background:i===cur?"#C9A25A":"rgba(255,255,255,0.25)",width:i===cur?24:6,transition:"all 0.3s ease",cursor:"pointer" }}/>
          ))}
        </div>

        <button onClick={next} style={{ width:"100%",background:"#C9A25A",color:"#fff",border:"none",borderRadius:14,padding:"15px",fontSize:16,fontWeight:700,cursor:"pointer",boxShadow:"0 4px 16px rgba(217,119,6,0.4)" }}>
          {cur === slides.length - 1 ? "🚀 Get Started" : "Next →"}
        </button>

        {cur === slides.length - 1 && (
          <button onClick={() => router.push("/login")} style={{ width:"100%",background:"transparent",color:"rgba(255,255,255,0.8)",border:"1px solid rgba(255,255,255,0.25)",borderRadius:14,padding:"13px",fontSize:15,cursor:"pointer",marginTop:12 }}>
            Already have an account? Login
          </button>
        )}
      </div>
    </main>
  );
}