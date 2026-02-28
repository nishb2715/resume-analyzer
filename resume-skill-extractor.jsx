import { useState, useRef } from "react";

const SKILL_CATEGORIES = [
  { id: "technical", label: "Technical", color: "#00f5d4" },
  { id: "programming", label: "Programming", color: "#f72585" },
  { id: "tools", label: "Tools & Platforms", color: "#fee440" },
  { id: "soft", label: "Soft Skills", color: "#9b5de5" },
  { id: "domain", label: "Domain Knowledge", color: "#f77f00" },
];

export default function ResumeSkillExtractor() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [skills, setSkills] = useState(null);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef();

  const readFileAsBase64 = (f) =>
    new Promise((res, rej) => {
      const reader = new FileReader();
      reader.onload = () => res(reader.result.split(",")[1]);
      reader.onerror = rej;
      reader.readAsDataURL(f);
    });

  const readFileAsText = (f) =>
    new Promise((res, rej) => {
      const reader = new FileReader();
      reader.onload = () => res(reader.result);
      reader.onerror = rej;
      reader.readAsText(f);
    });

  const handleFile = (f) => {
    if (!f) return;
    const validTypes = ["application/pdf", "text/plain", "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    if (!validTypes.includes(f.type) && !f.name.match(/\.(pdf|txt|doc|docx)$/i)) {
      setError("Please upload a PDF, TXT, DOC, or DOCX file.");
      return;
    }
    setFile(f);
    setSkills(null);
    setError(null);
  };

  const extractSkills = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);

    try {
      let messages;

      if (file.type === "application/pdf") {
        const base64Data = await readFileAsBase64(file);
        messages = [{
          role: "user",
          content: [
            {
              type: "document",
              source: { type: "base64", media_type: "application/pdf", data: base64Data }
            },
            {
              type: "text",
              text: `Extract all skills from this resume and categorize them. Return ONLY a JSON object with exactly these keys: "technical", "programming", "tools", "soft", "domain". Each key maps to an array of skill strings. Be thorough and include all skills mentioned. Example format:
{
  "technical": ["Machine Learning", "System Design"],
  "programming": ["Python", "JavaScript"],
  "tools": ["Docker", "AWS"],
  "soft": ["Leadership", "Communication"],
  "domain": ["Finance", "Healthcare"]
}
Return only valid JSON, no explanation.`
            }
          ]
        }];
      } else {
        const text = await readFileAsText(file);
        messages = [{
          role: "user",
          content: `Extract all skills from this resume text and categorize them. Return ONLY a JSON object with exactly these keys: "technical", "programming", "tools", "soft", "domain". Each key maps to an array of skill strings. Be thorough. Return only valid JSON.\n\nResume:\n${text}`
        }];
      }

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages
        })
      });

      const data = await response.json();
      const text = data.content?.map(c => c.text || "").join("") || "";
      const clean = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setSkills(parsed);
    } catch (err) {
      setError("Failed to extract skills. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const totalSkills = skills
    ? Object.values(skills).reduce((acc, arr) => acc + (arr?.length || 0), 0)
    : 0;

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0a0a0f",
      fontFamily: "'Courier New', monospace",
      color: "#e0e0e0",
      padding: "2rem",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Bebas+Neue&display=swap');
        * { box-sizing: border-box; }
        .upload-zone {
          border: 2px dashed #333;
          border-radius: 12px;
          padding: 3rem 2rem;
          text-align: center;
          transition: all 0.2s;
          cursor: pointer;
          background: #0f0f18;
        }
        .upload-zone:hover, .upload-zone.drag-over {
          border-color: #00f5d4;
          background: #0f0f1e;
          box-shadow: 0 0 40px rgba(0,245,212,0.08);
        }
        .btn {
          background: #00f5d4;
          color: #0a0a0f;
          border: none;
          padding: 0.9rem 2.5rem;
          font-family: 'Space Mono', monospace;
          font-weight: 700;
          font-size: 0.9rem;
          letter-spacing: 0.1em;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn:hover { background: #00d4b8; transform: translateY(-1px); }
        .btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
        .skill-chip {
          display: inline-block;
          padding: 0.3rem 0.8rem;
          border-radius: 20px;
          font-size: 0.75rem;
          font-family: 'Space Mono', monospace;
          margin: 0.25rem;
          border: 1px solid;
          transition: transform 0.15s;
        }
        .skill-chip:hover { transform: scale(1.05); }
        .category-card {
          background: #0f0f18;
          border: 1px solid #1e1e2e;
          border-radius: 12px;
          padding: 1.5rem;
          margin-bottom: 1rem;
        }
        .spinner {
          width: 40px; height: 40px;
          border: 3px solid #1e1e2e;
          border-top-color: #00f5d4;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin: 0 auto;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
        .fade-in { animation: fadeIn 0.4s ease forwards; }
      `}</style>

      <div style={{ maxWidth: 720, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ marginBottom: "2.5rem" }}>
          <h1 style={{
            fontFamily: "'Bebas Neue', sans-serif",
            fontSize: "clamp(2.5rem, 6vw, 4rem)",
            letterSpacing: "0.05em",
            color: "#fff",
            margin: 0,
            lineHeight: 1
          }}>
            SKILL<span style={{ color: "#00f5d4" }}>_</span>EXTRACTOR
          </h1>
          <p style={{ color: "#666", fontSize: "0.85rem", marginTop: "0.5rem", letterSpacing: "0.05em" }}>
            UPLOAD YOUR RESUME → AI EXTRACTS YOUR SKILLS
          </p>
        </div>

        {/* Upload Zone */}
        <div
          className={`upload-zone ${dragOver ? "drag-over" : ""}`}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFile(e.dataTransfer.files[0]);
          }}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.txt,.doc,.docx"
            style={{ display: "none" }}
            onChange={(e) => handleFile(e.target.files[0])}
          />
          <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>📄</div>
          {file ? (
            <div>
              <div style={{ color: "#00f5d4", fontWeight: 700 }}>{file.name}</div>
              <div style={{ color: "#666", fontSize: "0.8rem", marginTop: "0.3rem" }}>
                {(file.size / 1024).toFixed(1)} KB · Click to change
              </div>
            </div>
          ) : (
            <div>
              <div style={{ color: "#aaa", marginBottom: "0.5rem" }}>Drop your resume here</div>
              <div style={{ color: "#555", fontSize: "0.8rem" }}>PDF · TXT · DOC · DOCX</div>
            </div>
          )}
        </div>

        {error && (
          <div style={{ color: "#f72585", fontSize: "0.85rem", marginTop: "0.75rem", padding: "0.75rem", background: "#1a0010", borderRadius: 6, border: "1px solid #f7258533" }}>
            ⚠ {error}
          </div>
        )}

        {/* Extract Button */}
        <div style={{ marginTop: "1.5rem", display: "flex", gap: "1rem", alignItems: "center" }}>
          <button className="btn" onClick={extractSkills} disabled={!file || loading}>
            {loading ? "EXTRACTING..." : "EXTRACT SKILLS →"}
          </button>
          {file && !loading && (
            <button
              onClick={() => { setFile(null); setSkills(null); setError(null); fileRef.current.value = ""; }}
              style={{ background: "none", border: "1px solid #333", color: "#666", padding: "0.9rem 1.5rem", borderRadius: 6, cursor: "pointer", fontFamily: "inherit", fontSize: "0.8rem" }}
            >
              CLEAR
            </button>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ textAlign: "center", padding: "3rem" }}>
            <div className="spinner" />
            <div style={{ color: "#555", fontSize: "0.8rem", marginTop: "1rem", letterSpacing: "0.1em" }}>
              ANALYZING RESUME...
            </div>
          </div>
        )}

        {/* Results */}
        {skills && !loading && (
          <div className="fade-in" style={{ marginTop: "2.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "1.5rem" }}>
              <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "1.8rem", color: "#fff", margin: 0, letterSpacing: "0.05em" }}>
                SKILLS FOUND
              </h2>
              <span style={{ color: "#00f5d4", fontWeight: 700, fontSize: "0.9rem" }}>
                {totalSkills} total
              </span>
            </div>

            {SKILL_CATEGORIES.map(cat => {
              const items = skills[cat.id] || [];
              if (items.length === 0) return null;
              return (
                <div key={cat.id} className="category-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                    <span style={{ color: cat.color, fontWeight: 700, fontSize: "0.8rem", letterSpacing: "0.1em" }}>
                      {cat.label.toUpperCase()}
                    </span>
                    <span style={{ color: "#444", fontSize: "0.75rem" }}>{items.length} skills</span>
                  </div>
                  <div>
                    {items.map((skill, i) => (
                      <span
                        key={i}
                        className="skill-chip"
                        style={{
                          color: cat.color,
                          borderColor: cat.color + "44",
                          background: cat.color + "11",
                        }}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
