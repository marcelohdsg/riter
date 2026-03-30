import { useState, useEffect, useRef, useCallback } from "react";

import "primereact/resources/themes/lara-light-indigo/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";

import { RadioButton } from "primereact/radiobutton";
import { Dropdown } from "primereact/dropdown";
import { InputTextarea } from "primereact/inputtextarea";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { ProgressSpinner } from "primereact/progressspinner";
import { Toast } from "primereact/toast";

const MODES = [
  {
    value: "basic",
    label: "Basic",
    description:
      "Simplify language, use accessible vocabulary, clear and straightforward.",
  },
  {
    value: "executive",
    label: "Executive",
    description:
      "Direct and concise, business-oriented, action-focused, no fluff.",
  },
  {
    value: "technical",
    label: "Technical",
    description:
      "Precise terminology based on context, structured, detailed when needed.",
  },
  {
    value: "educational",
    label: "Educational",
    description: "Didactic tone, include examples when relevant, explanatory.",
  },
  {
    value: "negotiation",
    label: "Negotiation",
    description:
      "Diplomatic rather than aggressive, game theory-aware, focus on mutual benefit while protecting own interests.",
  },
];

const LANGUAGES = [
  { label: "Portuguese (BR)", value: "Portuguese (Brazilian)" },
  { label: "English (UK)", value: "English (British)" },
  { label: "French", value: "French" },
];

const MAP_SIZE = 360;
const RADIUS = 18;
const MIN = RADIUS;
const MAX = MAP_SIZE - RADIUS;

function ToneMap({ position, onChange }) {
  const mapRef = useRef(null);
  const dragging = useRef(false);

  const clamp = (v) => Math.max(MIN, Math.min(MAX, v));

  const posFromEvent = (e) => {
    const rect = mapRef.current.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clamp(cx - rect.left), y: clamp(cy - rect.top) };
  };

  const onMouseDown = (e) => {
    e.preventDefault();
    dragging.current = true;
    onChange(posFromEvent(e));
  };

  const onMouseMove = useCallback(
    (e) => {
      if (!dragging.current) return;
      onChange(posFromEvent(e));
    },
    [onChange]
  );

  const onMouseUp = useCallback(() => {
    dragging.current = false;
  }, []);

  useEffect(() => {
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("touchmove", onMouseMove);
    window.addEventListener("touchend", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("touchmove", onMouseMove);
      window.removeEventListener("touchend", onMouseUp);
    };
  }, [onMouseMove, onMouseUp]);

  const professionalPct = Math.round(
    ((MAP_SIZE - position.y - RADIUS) / (MAP_SIZE - 2 * RADIUS)) * 100
  );
  const expandedPct = Math.round(
    ((position.x - RADIUS) / (MAP_SIZE - 2 * RADIUS)) * 100
  );

  return (
    <div>
      <div
        ref={mapRef}
        onMouseDown={onMouseDown}
        onTouchStart={onMouseDown}
        style={{
          position: "relative",
          width: MAP_SIZE,
          height: MAP_SIZE,
          cursor: "crosshair",
          userSelect: "none",
          borderRadius: 8,
          overflow: "hidden",
          border: "1px solid #dee2e6",
          background: "#f8f9fa",
          backgroundImage:
            "linear-gradient(#dee2e6 1px, transparent 1px), linear-gradient(90deg, #dee2e6 1px, transparent 1px)",
          backgroundSize: `${MAP_SIZE / 3}px ${MAP_SIZE / 3}px`,
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 6,
            left: "50%",
            transform: "translateX(-50%)",
            fontSize: 11,
            color: "#6c757d",
            fontWeight: 500,
            pointerEvents: "none",
          }}
        >
          Professional
        </span>
        <span
          style={{
            position: "absolute",
            bottom: 6,
            left: "50%",
            transform: "translateX(-50%)",
            fontSize: 11,
            color: "#6c757d",
            fontWeight: 500,
            pointerEvents: "none",
          }}
        >
          Casual
        </span>
        <span
          style={{
            position: "absolute",
            left: 6,
            top: "50%",
            transform: "translateY(-50%) rotate(-90deg)",
            fontSize: 11,
            color: "#6c757d",
            fontWeight: 500,
            pointerEvents: "none",
          }}
        >
          Concise
        </span>
        <span
          style={{
            position: "absolute",
            right: 6,
            top: "50%",
            transform: "translateY(-50%) rotate(90deg)",
            fontSize: 11,
            color: "#6c757d",
            fontWeight: 500,
            pointerEvents: "none",
          }}
        >
          Expanded
        </span>

        <div
          style={{
            position: "absolute",
            left: position.x - RADIUS,
            top: position.y - RADIUS,
            width: RADIUS * 2,
            height: RADIUS * 2,
            borderRadius: "50%",
            background: "#e8500a",
            boxShadow: "0 2px 8px rgba(232,80,10,0.4)",
            border: "2.5px solid #fff",
            pointerEvents: "none",
          }}
        />
      </div>
      <div style={{ marginTop: 6, fontSize: 12, color: "#6c757d" }}>
        {professionalPct}% Professional · {expandedPct}% Expanded
      </div>
    </div>
  );
}

export default function App() {
  const [mode, setMode] = useState("basic");
  const [tonePos, setTonePos] = useState({ x: MAP_SIZE / 2, y: MAP_SIZE / 2 });
  const [language, setLanguage] = useState("English (British)");
  const [intent, setIntent] = useState("");
  const [originalText, setOriginalText] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const toast = useRef(null);
  const debounceRef = useRef(null);

  const professionalPct = Math.round(
    ((MAP_SIZE - tonePos.y - RADIUS) / (MAP_SIZE - 2 * RADIUS)) * 100
  );
  const expandedPct = Math.round(
    ((tonePos.x - RADIUS) / (MAP_SIZE - 2 * RADIUS)) * 100
  );

  const rewrite = useCallback(async () => {
    if (!originalText.trim()) {
      setResult("");
      return;
    }

    const modeObj = MODES.find((m) => m.value === mode);
    const systemPrompt = `You are a professional text rewriter. Rewrite the following text with these parameters:

MODE: ${modeObj.label} - ${modeObj.description}
TONE: ${professionalPct}% Professional, ${expandedPct}% Expanded
INTENT: ${intent || "General rewrite"}
TARGET LANGUAGE: ${language}

Rewrite the text to match these specifications exactly. Output ONLY the rewritten text, no explanations.`;

    setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": import.meta.env.VITE_ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1500,
          system: systemPrompt,
          messages: [{ role: "user", content: originalText }],
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.error?.message || "API error");
      }

      const data = await res.json();
      setResult(data.content[0].text);
    } catch (err) {
      toast.current?.show({
        severity: "error",
        summary: "Error",
        detail: err.message,
        life: 4000,
      });
    } finally {
      setLoading(false);
    }
  }, [mode, tonePos, language, intent, originalText]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(rewrite, 800);
    return () => clearTimeout(debounceRef.current);
  }, [rewrite]);

  const copyToClipboard = () => {
    if (!result) return;
    navigator.clipboard.writeText(result).then(() => {
      toast.current?.show({
        severity: "success",
        summary: "Copied!",
        detail: "Result copied to clipboard",
        life: 2000,
      });
    });
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f0f2f5", padding: "24px" }}>
      <Toast ref={toast} />

      <div style={{ maxWidth: 1300, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1
            style={{
              margin: 0,
              fontSize: 26,
              fontWeight: 700,
              color: "#1e293b",
            }}
          >
            Riter
          </h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
            AI-powered text rewriter with tone &amp; style controls
          </p>
        </div>

        {/* Three-column layout */}
        <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
          {/* LEFT: Tuning */}
          <div
            style={{
              width: 420,
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            {/* Mode */}
            <Card>
              <h3
                style={{
                  margin: "0 0 12px",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#94a3b8",
                  textTransform: "uppercase",
                  letterSpacing: "0.07em",
                }}
              >
                Mode
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {MODES.map((m) => (
                  <div
                    key={m.value}
                    style={{ display: "flex", alignItems: "center", gap: 10 }}
                  >
                    <RadioButton
                      inputId={m.value}
                      name="mode"
                      value={m.value}
                      onChange={(e) => setMode(e.value)}
                      checked={mode === m.value}
                    />
                    <label
                      htmlFor={m.value}
                      style={{ cursor: "pointer", fontSize: 14 }}
                    >
                      {m.label}
                    </label>
                  </div>
                ))}
              </div>
            </Card>

            {/* Tone */}
            <Card>
              <h3
                style={{
                  margin: "0 0 12px",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#94a3b8",
                  textTransform: "uppercase",
                  letterSpacing: "0.07em",
                }}
              >
                Tone
              </h3>
              <ToneMap position={tonePos} onChange={setTonePos} />
            </Card>

            {/* Language */}
            <Card>
              <h3
                style={{
                  margin: "0 0 12px",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#94a3b8",
                  textTransform: "uppercase",
                  letterSpacing: "0.07em",
                }}
              >
                Language
              </h3>
              <Dropdown
                value={language}
                options={LANGUAGES}
                onChange={(e) => setLanguage(e.value)}
                style={{ width: "100%" }}
              />
            </Card>

            {/* Intent */}
            <Card>
              <h3
                style={{
                  margin: "0 0 12px",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#94a3b8",
                  textTransform: "uppercase",
                  letterSpacing: "0.07em",
                }}
              >
                Intent
              </h3>
              <InputTextarea
                value={intent}
                onChange={(e) => {
                  if (e.target.value.length <= 200) setIntent(e.target.value);
                }}
                placeholder="Describe your goal with this rewrite..."
                rows={3}
                style={{ width: "100%", resize: "none" }}
              />
              <div
                style={{
                  textAlign: "right",
                  fontSize: 11,
                  color: "#94a3b8",
                  marginTop: 4,
                }}
              >
                {intent.length}/200
              </div>
            </Card>
          </div>

          {/* CENTER: Original */}
          <div style={{ flex: 1 }}>
            <Card style={{ height: "100%" }}>
              <h3
                style={{
                  margin: "0 0 12px",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#94a3b8",
                  textTransform: "uppercase",
                  letterSpacing: "0.07em",
                }}
              >
                Original Text
              </h3>
              <InputTextarea
                value={originalText}
                onChange={(e) => {
                  if (e.target.value.length <= 1200)
                    setOriginalText(e.target.value);
                }}
                placeholder="Enter text to rewrite..."
                rows={22}
                style={{ width: "100%", resize: "none" }}
              />
              <div
                style={{
                  textAlign: "right",
                  fontSize: 11,
                  color: "#94a3b8",
                  marginTop: 4,
                }}
              >
                {originalText.length}/1200
              </div>
            </Card>
          </div>

          {/* RIGHT: Result */}
          <div style={{ flex: 1 }}>
            <Card style={{ height: "100%" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <h3
                  style={{
                    margin: 0,
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#94a3b8",
                    textTransform: "uppercase",
                    letterSpacing: "0.07em",
                  }}
                >
                  Result
                </h3>
                <Button
                  icon="pi pi-copy"
                  label="Copy"
                  size="small"
                  outlined
                  onClick={copyToClipboard}
                  disabled={!result}
                />
              </div>

              <div
                style={{
                  minHeight: 420,
                  maxHeight: 560,
                  overflowY: "auto",
                  background: "#f8f9fa",
                  borderRadius: 6,
                  border: "1px solid #dee2e6",
                  padding: "12px 14px",
                  display: "flex",
                  alignItems: loading ? "center" : "flex-start",
                  justifyContent: loading ? "center" : "flex-start",
                }}
              >
                {loading ? (
                  <ProgressSpinner style={{ width: 40, height: 40 }} />
                ) : result ? (
                  <p
                    style={{
                      margin: 0,
                      lineHeight: 1.75,
                      fontSize: 14,
                      color: "#1e293b",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {result}
                  </p>
                ) : (
                  <p style={{ margin: 0, color: "#94a3b8", fontSize: 14 }}>
                    {originalText.trim()
                      ? "Waiting..."
                      : "Enter text on the left to see the rewritten result here."}
                  </p>
                )}
              </div>

              {result && (
                <div
                  style={{
                    textAlign: "right",
                    fontSize: 11,
                    color: "#94a3b8",
                    marginTop: 4,
                  }}
                >
                  {result.length} chars
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
