import { useState, useEffect, useRef } from "react";
import axios from "axios";

const API = "http://localhost:8080";

export default function App() {
  const [time, setTime]         = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [alarm, setAlarm]       = useState({ hours: "", minutes: "", seconds: "", ampm: "AM" });
  const [alarmSet, setAlarmSet] = useState(false);
  const [ringing, setRinging]   = useState(false);
  const beepRef                 = useRef(null);
  const audioCtx                = useRef(null);
  const alarmAudio              = useRef(new Audio("/alarm.m4r"));

  const pad = (n) => String(n).padStart(2, "0");

  const beep = () => {
    try {
      if (!audioCtx.current) {
        audioCtx.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx  = audioCtx.current;
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.8);
    } catch (e) {
      console.log("Audio error:", e);
    }
  };

  const startBeeping = () => {
    alarmAudio.current.loop = true;
    alarmAudio.current.play().catch(() => beep());
    beepRef.current = setInterval(() => {}, 1000);
  };

  const stopBeeping = () => {
    alarmAudio.current.pause();
    alarmAudio.current.currentTime = 0;
    clearInterval(beepRef.current);
    beepRef.current = null;
  };

  const to24h = (h, ampm) => {
    let hour = parseInt(h);
    if (ampm === "AM" && hour === 12) return 0;
    if (ampm === "PM" && hour !== 12) return hour + 12;
    return hour;
  };

  const getTimeLeft = () => {
    if (!alarmSet || alarm.hours === "" || alarm.minutes === "") return null;
    const nowTotal   = time.hours * 3600 + time.minutes * 60 + time.seconds;
    const alarm24    = to24h(alarm.hours, alarm.ampm);
    const alarmTotal = alarm24 * 3600 + parseInt(alarm.minutes) * 60 + parseInt(alarm.seconds || 0);
    let diff = alarmTotal - nowTotal;
    if (diff < 0) diff += 86400;
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    const s = diff % 60;
    if (h > 0) return `${h}h ${m}m left`;
    if (m > 0) return `${m}m ${s}s left`;
    return `${s}s left`;
  };

  useEffect(() => {
    const iv = setInterval(async () => {
      try {
        const res = await axios.get(`${API}/time`);
        setTime(res.data);
      } catch {}
    }, 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (!alarmSet) return;
    const iv = setInterval(async () => {
      try {
        const res = await axios.get(`${API}/alarm`);
        if (res.data.ring) {
          setRinging(true);
          startBeeping();
        }
      } catch {}
    }, 1000);
    return () => clearInterval(iv);
  }, [alarmSet]);

  const handleSetAlarm = async () => {
    if (alarm.hours === "" || alarm.minutes === "") return;
    try {
      await axios.post(`${API}/setalarm`, {
        hours:   to24h(alarm.hours, alarm.ampm),
        minutes: parseInt(alarm.minutes),
        seconds: parseInt(alarm.seconds || 0),
      });
      setAlarmSet(true);
      setRinging(false);
    } catch {
      alert("Cannot reach C++ server! Make sure Terminal 1 shows: Server running on http://localhost:8080");
    }
  };

  const handleCancel = () => {
    stopBeeping();
    setAlarmSet(false);
    setRinging(false);
    setAlarm({ hours: "", minutes: "", seconds: "", ampm: "AM" });
    axios.delete(`${API}/alarm`).catch(() => {});
  };

  const hours12 = time.hours % 12 || 12;
  const ampm    = time.hours >= 12 ? "PM" : "AM";

  const ampmBtn = (val) => ({
    padding: "8px 14px", borderRadius: "6px", cursor: "pointer",
    border: "1px solid #333", outline: "none",
    fontSize: "0.85rem", letterSpacing: "0.1em",
    background: alarm.ampm === val ? "#fff" : "transparent",
    color: alarm.ampm === val ? "#000" : "#555",
    fontFamily: "'Courier New', monospace"
  });

  return (
    <div style={{
      minHeight: "100vh", background: "#000",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      fontFamily: "'Courier New', monospace",
      color: "#fff", userSelect: "none", padding: "20px"
    }}>

      {/* WAKE UP banner */}
      {ringing && (
        <div style={{
          fontSize: "clamp(2rem, 6vw, 3.5rem)",
          fontWeight: "bold", letterSpacing: "0.15em",
          animation: "flicker 0.5s infinite alternate",
          marginBottom: "32px", color: "#fff"
        }}>
          WAKE UP!
        </div>
      )}

      {/* Label */}
      <div style={{ color: "#555", fontSize: "0.8rem", letterSpacing: "0.25em", marginBottom: "12px" }}>
        CURRENT TIME
      </div>

      {/* Clock */}
      <div style={{ display: "flex", alignItems: "flex-end", gap: "16px", marginBottom: "48px" }}>
        <div style={{
          fontSize: "clamp(3rem, 10vw, 6.5rem)",
          fontWeight: "bold", letterSpacing: "0.06em", lineHeight: 1,
          animation: ringing ? "flicker 0.5s infinite alternate" : "none"
        }}>
          {pad(hours12)}:{pad(time.minutes)}:{pad(time.seconds)}
        </div>
        <div style={{ fontSize: "1.2rem", color: "#555", letterSpacing: "0.2em", marginBottom: "8px" }}>
          {ampm}
        </div>
      </div>

      {/* Card */}
      <div style={{
        background: "#111", borderRadius: "16px", padding: "28px 36px",
        border: "1px solid #222", textAlign: "center", minWidth: "320px"
      }}>
        <div style={{ color: "#555", fontSize: "0.8rem", letterSpacing: "0.25em", marginBottom: "16px" }}>
          SET ALARM
        </div>

        {/* Inputs */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", marginBottom: "20px" }}>
          {["hours", "minutes", "seconds"].map((field, i) => (
            <span key={field} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {i > 0 && <span style={{ color: "#444", fontSize: "1.6rem" }}>:</span>}
              <input
                type="number" min="0"
                max={field === "hours" ? 12 : 59}
                placeholder={field === "hours" ? "HH" : field === "minutes" ? "MM" : "SS"}
                value={alarm[field]}
                onChange={e => setAlarm({ ...alarm, [field]: e.target.value })}
                style={{
                  width: "60px", padding: "10px 4px", textAlign: "center",
                  background: "#1a1a1a", border: "1px solid #333",
                  borderRadius: "8px", color: "#fff", fontSize: "1.2rem",
                  outline: "none", fontFamily: "'Courier New', monospace"
                }}
              />
            </span>
          ))}
          <div style={{ display: "flex", flexDirection: "column", gap: "4px", marginLeft: "8px" }}>
            <button style={ampmBtn("AM")} onClick={() => setAlarm({ ...alarm, ampm: "AM" })}>AM</button>
            <button style={ampmBtn("PM")} onClick={() => setAlarm({ ...alarm, ampm: "PM" })}>PM</button>
          </div>
        </div>

        {/* Buttons */}
        <div style={{ display: "flex", gap: "10px", justifyContent: "center", marginBottom: "12px" }}>
          <button onClick={handleSetAlarm} style={{
            padding: "10px 28px", borderRadius: "8px",
            border: "1px solid #fff", cursor: "pointer",
            background: "transparent", color: "#fff",
            fontSize: "0.85rem", letterSpacing: "0.15em", outline: "none"
          }}>
            {alarmSet ? "UPDATE ALARM" : "SET ALARM"}
          </button>

          {(alarmSet || ringing) && (
            <button onClick={handleCancel} style={{
              padding: "10px 28px", borderRadius: "8px",
              border: "1px solid #ff4444", cursor: "pointer",
              background: "transparent", color: "#ff4444",
              fontSize: "0.85rem", letterSpacing: "0.15em", outline: "none"
            }}>
              {ringing ? "STOP" : "CANCEL"}
            </button>
          )}
        </div>

        {/* Countdown */}
        {alarmSet && !ringing && (
          <>
            <div style={{ color: "#555", fontSize: "0.85rem", letterSpacing: "0.1em" }}>
              {getTimeLeft()}
            </div>
            <div style={{ color: "#333", fontSize: "0.75rem", marginTop: "6px", letterSpacing: "0.1em" }}>
              alarm at {pad(parseInt(alarm.hours))}:{pad(parseInt(alarm.minutes))} {alarm.ampm}
            </div>
          </>
        )}
      </div>

      <style>{`
        @keyframes flicker { from{opacity:1} to{opacity:0.3} }
        input::-webkit-inner-spin-button { -webkit-appearance: none; }
        input[type=number] { -moz-appearance: textfield; }
      `}</style>
    </div>
  );
}