// components/ChatWindow.jsx
"use client";
import { useState, useEffect, useRef } from "react";
import { supabase } from "./supabaseClient";

function chatAvatarStyle(name) {
  const hue = name ? [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360 : 160;
  const initials = name?.split(" ").slice(0, 2).map(w => w[0]).join("") ?? "?";
  return { hue, initials };
}

export default function ChatWindow({ bookingId, currentUserId, otherPersonName, onClose }) {
  useEffect(() => {
    localStorage.setItem(`chat_last_seen_${bookingId}`, Date.now().toString());
    return () => localStorage.setItem(`chat_last_seen_${bookingId}`, Date.now().toString());
  }, [bookingId]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    // Load history
    const fetchMessages = async () => {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("booking_id", bookingId)
        .order("created_at", { ascending: true });
      setMessages(data || []);
      setLoading(false);
    };
    fetchMessages();

    // Check if this chat is blocked
    supabase.from("chat_blocks").select("booking_id").eq("booking_id", bookingId).maybeSingle()
      .then(({ data }) => setBlocked(!!data));

    // Subscribe to realtime
    const channel = supabase
      .channel(`chat:${bookingId}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `booking_id=eq.${bookingId}`,
      }, (payload) => {
        setMessages((prev) => [...prev, payload.new]);
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [bookingId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleReport = async () => {
    const reason = window.prompt(`Report/block ${otherPersonName}? Enter a reason (or Cancel to skip):`);
    if (!reason || !reason.trim()) return;
    await supabase.from("reports").insert([{ booking_id: bookingId, reporter_id: currentUserId, reason: reason.trim() }]);
    await supabase.from("chat_blocks").upsert([{ booking_id: bookingId, blocked_by: currentUserId }]);
    setBlocked(true);
    alert("Thanks — we've received your report. This chat is now blocked.");
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    await supabase.from("messages").insert([{
      booking_id: bookingId,
      sender_id: currentUserId,
      content: text,
    }]);

    // Notify the other person
    const { data: booking, error: bookingErr } = await supabase
      .from("bookings")
      .select("student_id, tutor_id, students(user_id), tutor_profiles(user_id)")
      .eq("id", bookingId)
      .single();
    if (bookingErr) console.error("Chat notify — booking lookup failed:", bookingErr.message);
    if (booking) {
      const recipientUserId = booking.students?.user_id === currentUserId
        ? booking.tutor_profiles?.user_id
        : booking.students?.user_id;
      if (!recipientUserId) {
        console.warn("Chat notify — recipientUserId missing.", booking.students, booking.tutor_profiles);
      } else if (recipientUserId !== currentUserId) {
        const { error: notifErr } = await supabase.from("notifications").insert([{
          user_id: recipientUserId,
          type: "new_message",
          title: `New message`,
          body: text.length > 60 ? text.slice(0, 60) + "…" : text,
          link_booking_id: bookingId,
        }]);
        if (notifErr) console.error("Chat notify — insert failed:", notifErr.message);
      }
    }
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)",
      zIndex: 500, display: "flex", alignItems: "flex-end", justifyContent: "center"
    }}>
      <div style={{
        background: "#fff", borderRadius: "24px 24px 0 0",
        width: "100%", maxWidth: 520, height: "75vh",
        display: "flex", flexDirection: "column",
        boxShadow: "0 -8px 40px rgba(0,0,0,0.15)"
      }}>
        {/* Header */}
        <div style={{
          background: "#064E3B", borderRadius: "20px 20px 0 0",
          padding: "16px 20px", display: "flex",
          justifyContent: "space-between", alignItems: "center", flexShrink: 0
        }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:36, height:36, borderRadius:"50%", background:`hsl(${chatAvatarStyle(otherPersonName).hue},45%,32%)`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:700, color:"#fff", flexShrink:0 }}>
              {chatAvatarStyle(otherPersonName).initials}
            </div>
            <div>
              <p style={{ color: "#fff", fontWeight: 700, fontSize: 15, margin: 0 }}>
                {otherPersonName}
              </p>
              <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 11, margin: "2px 0 0" }}>
                Ask questions before confirming
              </p>
            </div>
          </div>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            {!blocked && (
              <button onClick={handleReport} title="Report or block this user" style={{
                background: "rgba(255,255,255,0.15)", border: "none",
                borderRadius: "50%", width: 32, height: 32,
                color: "#fff", fontSize: 14, cursor: "pointer"
              }}>🚩</button>
            )}
            <button onClick={onClose} style={{
              background: "rgba(255,255,255,0.15)", border: "none",
              borderRadius: "50%", width: 32, height: 32,
              color: "#fff", fontSize: 18, cursor: "pointer"
            }}>✕</button>
          </div>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 16px 8px" }}>
          {loading && <p style={{ color: "#aaa", textAlign: "center", fontSize: 13 }}>Loading…</p>}
          {!loading && messages.length === 0 && (
            <div style={{ textAlign: "center", padding: "32px 24px" }}>
              <p style={{ fontSize: 32, margin: "0 0 8px" }}>👋</p>
              <p style={{ color: "#555", fontSize: 14, fontWeight: 600, margin: "0 0 4px" }}>
                Start the conversation
              </p>
              <p style={{ color: "#aaa", fontSize: 12, margin: 0 }}>
                Ask about availability, teaching style, or location
              </p>
            </div>
          )}
          {messages.map((msg) => {
            const isMe = msg.sender_id === currentUserId;
            return (
              <div key={msg.id} style={{
                display: "flex", justifyContent: isMe ? "flex-end" : "flex-start",
                marginBottom: 10
              }}>
                <div style={{
                  maxWidth: "78%", padding: "10px 14px", borderRadius: isMe
                    ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
                  background: isMe ? "#064E3B" : "#F3F4F6",
                  color: isMe ? "#fff" : "#111",
                  fontSize: 14, lineHeight: 1.5,
                  boxShadow: isMe ? "0 2px 8px rgba(6,78,59,0.15)" : "0 1px 3px rgba(0,0,0,0.04)"
                }}>
                  {msg.content}
                  <div style={{
                    fontSize: 10, opacity: 0.55, marginTop: 4,
                    textAlign: isMe ? "right" : "left"
                  }}>
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef}/>
        </div>

        {/* Input */}
        {blocked ? (
          <div style={{ padding: "16px 20px 28px", borderTop: "1px solid #f0f0f0", textAlign: "center" }}>
            <p style={{ color: "#9CA3AF", fontSize: 13, margin: 0 }}>🚫 This chat is blocked and can no longer be used.</p>
          </div>
        ) : (
          <div style={{
            padding: "12px 16px 24px", borderTop: "1px solid #f0f0f0",
            display: "flex", gap: 10, flexShrink: 0, alignItems: "center"
          }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Type a message…"
              style={{
                flex: 1, border: "1.5px solid #e5e7eb", borderRadius: 24,
                padding: "11px 18px", fontSize: 14, outline: "none", color: "#111", background: "#FAFAFA"
              }}
            />
            <button onClick={sendMessage} style={{
              background: "#064E3B", color: "#fff", border: "none",
              borderRadius: "50%", width: 42, height: 42, fontSize: 18,
              cursor: "pointer", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 8px rgba(6,78,59,0.25)"
            }}>↑</button>
          </div>
        )}
      </div>
    </div>
  );
}