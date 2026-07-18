"use client";

export default function WizardShell({ step, totalSteps, icon, title, subtitle, error, onBack, footer, maxWidth = 420, children }) {
  return (
    <div style={{ position:"fixed",inset:0,background:"rgba(2,10,8,0.82)",backdropFilter:"blur(10px)",WebkitBackdropFilter:"blur(10px)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:16 }}>
      <div style={{ background:"linear-gradient(160deg, #124b37 0%, #0a2e22 100%)",borderRadius:28,width:"100%",maxWidth,maxHeight:"90vh",boxShadow:"0 30px 90px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.12)",position:"relative",overflow:"hidden" }}>
        <style>{`@keyframes wizFadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}.wiz-in{animation:wizFadeUp 0.35s ease both;}`}</style>

        <div style={{ position:"absolute",width:220,height:220,borderRadius:"50%",background:"#10b981",top:-60,left:-60,filter:"blur(60px)",opacity:0.25,pointerEvents:"none" }}/>
        <div style={{ position:"absolute",width:170,height:170,borderRadius:"50%",background:"#C9A25A",bottom:-60,right:-60,filter:"blur(60px)",opacity:0.2,pointerEvents:"none" }}/>

        <div style={{ position:"relative",padding:24,maxHeight:"90vh",overflowY:"auto" }}>

          <button onClick={onBack} style={{ position:"absolute",top:24,right:24,background:"rgba(255,255,255,0.15)",border:"none",borderRadius:"50%",width:32,height:32,fontSize:16,color:"#fff",cursor:"pointer",zIndex:1 }}>✕</button>

          <div style={{ marginBottom:18,paddingRight:40 }}>
            <div style={{ display:"flex",justifyContent:"space-between",marginBottom:6 }}>
              <p style={{ color:"rgba(255,255,255,0.65)",fontSize:12,margin:0 }}>Step {step+1} of {totalSteps}</p>
              <p style={{ color:"rgba(255,255,255,0.65)",fontSize:12,margin:0 }}>{Math.round(((step+1)/totalSteps)*100)}%</p>
            </div>
            <div style={{ background:"rgba(255,255,255,0.15)",borderRadius:10,height:5,overflow:"hidden" }}>
              <div style={{ background:"#C9A25A",height:"100%",width:`${((step+1)/totalSteps)*100}%`,borderRadius:10,transition:"width 0.4s ease" }}/>
            </div>
          </div>

          <div className="wiz-in" style={{ background:"rgba(255,255,255,0.92)",backdropFilter:"blur(16px)",borderRadius:18,padding:"22px 18px" }}>
            <div style={{ textAlign:"center",marginBottom:18 }}>
              <div style={{ fontSize:40,marginBottom:8 }}>{icon}</div>
              <h3 style={{ fontSize:17,fontWeight:700,color:"#064E3B",margin:"0 0 4px" }}>{title}</h3>
              <p style={{ fontSize:12,color:"#888",margin:0 }}>{subtitle}</p>
            </div>

            {error && <div style={{ background:"#fef2f2",borderRadius:10,padding:"10px 14px",marginBottom:12,color:"#dc2626",fontSize:13 }}>{error}</div>}

            {children}

            {footer}
          </div>
        </div>
      </div>
    </div>
  );
}