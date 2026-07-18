// components/NotificationBell.jsx
"use client";
import { useState, useEffect, useRef } from "react";
import { supabase } from "./supabaseClient";

const ICONS = {
  referral_bonus: "🎁",
  verification_approved: "🛡️",
  verification_rejected: "📋",
  booking_request: "📅",
  booking_confirmed: "✅",
  booking_declined: "✕",
  new_bid: "🎯",
  bid_accepted: "🎉",
  bid_rejected: "📋",
  new_message: "💬",
  session_reminder: "⏰",
};

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  return `${Math.floor(diff/86400)}d ago`;
}

export default function NotificationBell({ userId, onNavigate }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const ref = useRef(null);

  const fetchNotifications = async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(30);
    setNotifications(data || []);
  };

  useEffect(() => {
    fetchNotifications();
    if (!userId) return;
    const channel = supabase
      .channel(`notif-${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        (payload) => setNotifications(prev => [payload.new, ...prev]))
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [userId]);

  useEffect(() => {
    const handleClickOutside = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllRead = async () => {
    const unreadIds = notifications.filter(n => !n.read).map(n => n.id);
    if (unreadIds.length === 0) return;
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    await supabase.from("notifications").update({ read: true }).in("id", unreadIds);
  };

  const handleOpen = () => {
    setOpen(o => !o);
    if (!open) markAllRead();
  };

  const handleClickNotif = (n) => {
    setOpen(false);
    if (onNavigate) onNavigate(n);
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button onClick={handleOpen}
        style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.25)", borderRadius: "50%",
          width: 38, height: 38, cursor: "pointer", position: "relative",
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17 }}>
        🔔
        {unreadCount > 0 && (
          <span style={{ position: "absolute", top: -2, right: -2, background: "#D97706",
            color: "#fff", borderRadius: "50%", minWidth: 16, height: 16, fontSize: 10,
            fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 3px" }}>
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(4,20,15,0.65)", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)", zIndex: 499, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div onClick={(e) => e.stopPropagation()} style={{ position: "relative", width: "90%", maxWidth: 360, maxHeight: "70vh",
          background: "linear-gradient(160deg, #0a3d2c 0%, #06231a 100%)", borderRadius: 24, boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
          overflowY: "auto", overflowX: "hidden", zIndex: 500, border: "1px solid rgba(255,255,255,0.12)" }}>
          <div style={{ position: "absolute", width: 160, height: 160, borderRadius: "50%", background: "#10b981", top: -50, left: -50, filter: "blur(50px)", opacity: 0.25, pointerEvents: "none" }}/>
          <div style={{ position: "absolute", width: 130, height: 130, borderRadius: "50%", background: "#C9A25A", bottom: -40, right: -40, filter: "blur(50px)", opacity: 0.2, pointerEvents: "none" }}/>
          <div style={{ padding: "14px 16px", borderBottom: "1px solid rgba(255,255,255,0.12)", position: "sticky", top: 0, background: "rgba(10,61,44,0.85)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", zIndex: 1 }}>
            <p style={{ fontSize: 14, fontWeight: 700, color: "#fff", margin: 0 }}>Notifications</p>
          </div>
          {notifications.length === 0 ? (
            <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 13, textAlign: "center", padding: "32px 16px", position: "relative" }}>No notifications yet</p>
          ) : (
            notifications.map(n => (
              <div key={n.id} onClick={() => handleClickNotif(n)}
                style={{ display: "flex", gap: 10, padding: "12px 16px", borderBottom: "1px solid rgba(255,255,255,0.08)",
                  cursor: "pointer", background: n.read ? "rgba(255,255,255,0.03)" : "rgba(217,119,6,0.12)", position: "relative" }}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>{ICONS[n.type] || "🔔"}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13, fontWeight: 600, color: "#fff", margin: "0 0 2px" }}>{n.title}</p>
                  {n.body && <p style={{ fontSize: 12, color: "rgba(255,255,255,0.65)", margin: "0 0 4px", lineHeight: 1.4 }}>{n.body}</p>}
                  <p style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", margin: 0 }}>{timeAgo(n.created_at)}</p>
                </div>
                {!n.read && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#D97706", flexShrink: 0, marginTop: 4 }}/>}
              </div>
            ))
          )}
        </div>
        </div>
      )}
    </div>
  );
}