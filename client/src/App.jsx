import { useState, useRef } from "react";

const DIFF_CATEGORIES = [
  { key: "layout",  label: "Layout",  color: "text-blue-400",   bg: "bg-blue-400/10"   },
  { key: "spacing", label: "Spacing", color: "text-yellow-400", bg: "bg-yellow-400/10" },
  { key: "missing", label: "Missing", color: "text-red-400",    bg: "bg-red-400/10"    },
  { key: "colors",  label: "Colors",  color: "text-purple-400", bg: "bg-purple-400/10" },
];

export default function App() {
  const [imageFile, setImageFile]     = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [prompt, setPrompt]           = useState("");
  const [html, setHtml]               = useState("");
  const [feedback, setFeedback]       = useState("");
  const [diff, setDiff]               = useState(null);
  const [generating, setGenerating]   = useState(false);
  const [refining, setRefining]       = useState(false);
  const [comparing, setComparing]     = useState(false);
  const [error, setError]             = useState("");
  const [dragging, setDragging]       = useState(false);
  const fileInputRef = useRef(null);

  function handleFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setHtml("");
    setDiff(null);
    setError("");
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }

  async function handleGenerate() {
    if (!imageFile || generating) return;
    setGenerating(true);
    setError("");
    setDiff(null);

    const formData = new FormData();
    formData.append("image", imageFile);
    if (prompt.trim()) formData.append("prompt", prompt);

    try {
      const res = await fetch("/generate", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setHtml(data.html);
      runCompare(data.html);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function runCompare(generatedHTML) {
    setComparing(true);
    const formData = new FormData();
    formData.append("image", imageFile);
    formData.append("html", generatedHTML);
    try {
      const res = await fetch("/compare", { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok) setDiff(data);
    } catch {
      // non-blocking
    } finally {
      setComparing(false);
    }
  }

  async function handleRefine() {
    if (!html || !feedback.trim() || refining) return;
    setRefining(true);
    setError("");

    try {
      const res = await fetch("/refine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html, feedback }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setHtml(data.html);
      setFeedback("");
      setDiff(null);
      runCompare(data.html);
    } catch (err) {
      setError(err.message);
    } finally {
      setRefining(false);
    }
  }

  function handleReset() {
    setImageFile(null);
    setImagePreview(null);
    setPrompt("");
    setHtml("");
    setFeedback("");
    setDiff(null);
    setError("");
  }

  const isWorking = generating || refining;

  // ─── Landing / upload screen ───────────────────────────────────────────────
  if (!imageFile) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center p-8">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight mb-2">AI Website Synthesizer</h1>
          <p className="text-gray-500 text-sm">Upload a design screenshot, describe your vision, get a new website.</p>
        </div>

        <div className="w-full max-w-md space-y-3">
          <div
            onClick={() => fileInputRef.current.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`cursor-pointer rounded-xl border-2 border-dashed h-52 flex flex-col items-center justify-center gap-2 transition-colors select-none
              ${dragging ? "border-blue-500 bg-blue-500/10" : "border-gray-700 hover:border-gray-500 bg-gray-900/50"}`}
          >
            <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-gray-400 text-sm">Drop a screenshot here</p>
            <p className="text-gray-600 text-xs">or click to browse · PNG, JPG, WebP</p>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
          </div>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the website you want to create..."
            rows={3}
            className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 resize-none focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>
      </div>
    );
  }

  // ─── Main workspace ────────────────────────────────────────────────────────
  return (
    <div className="h-screen bg-gray-950 text-white flex flex-col overflow-hidden">

      {/* Header */}
      <header className="shrink-0 flex items-center justify-between px-5 py-3 border-b border-gray-800">
        <h1 className="text-sm font-semibold">AI Website Synthesizer</h1>
        <div className="flex items-center gap-4">
          {error && <p className="text-red-400 text-xs">{error}</p>}
          <button onClick={handleReset} className="text-xs text-gray-500 hover:text-white transition-colors">
            ← New
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden min-h-0">

        {/* ── Sidebar ─────────────────────────────────────────────────────── */}
        <aside className="w-72 shrink-0 border-r border-gray-800 flex flex-col overflow-y-auto">

          {/* Original thumbnail */}
          <div className="p-4 border-b border-gray-800">
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-2">Original</p>
            <img src={imagePreview} alt="original" className="w-full rounded-lg object-cover max-h-44" />
          </div>

          {/* Prompt + Generate */}
          <div className="p-4 border-b border-gray-800 space-y-2">
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Prompt</p>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe what you want..."
              rows={3}
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 resize-none focus:outline-none focus:border-blue-500 transition-colors"
            />
            <button
              onClick={handleGenerate}
              disabled={isWorking}
              className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-gray-800 disabled:text-gray-600 disabled:cursor-not-allowed text-sm font-medium transition-colors"
            >
              {generating ? "Generating..." : html ? "Regenerate" : "Generate"}
            </button>
          </div>

          {/* Refine — appears after first generation */}
          {html && (
            <div className="p-4 space-y-2">
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Refine</p>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="What should change? e.g. make the hero font larger, add a dark background to the nav..."
                rows={4}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 resize-none focus:outline-none focus:border-emerald-500 transition-colors"
              />
              <button
                onClick={handleRefine}
                disabled={!feedback.trim() || isWorking}
                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-800 disabled:text-gray-600 disabled:cursor-not-allowed text-sm font-medium transition-colors"
              >
                {refining ? "Improving..." : "Improve"}
              </button>
            </div>
          )}
        </aside>

        {/* ── Main area ───────────────────────────────────────────────────── */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">

          {!html ? (
            <div className="flex-1 flex items-center justify-center">
              {generating ? (
                <div className="flex flex-col items-center gap-3 text-sm text-gray-500">
                  <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  Synthesizing your website...
                </div>
              ) : (
                <p className="text-sm text-gray-600">Press Generate to synthesize your website</p>
              )}
            </div>
          ) : (
            <>
              {/* Side-by-side comparison */}
              <div className="flex flex-1 min-h-0 overflow-hidden border-b border-gray-800">

                {/* Original */}
                <div className="w-1/2 border-r border-gray-800 flex flex-col min-h-0">
                  <div className="shrink-0 px-4 py-2 border-b border-gray-800 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-gray-500"></span>
                    <span className="text-xs text-gray-500 font-medium uppercase tracking-wider">Original</span>
                  </div>
                  <div className="flex-1 overflow-auto bg-gray-900 flex items-start justify-center p-4">
                    <img src={imagePreview} alt="original" className="max-w-full rounded-lg shadow-lg" />
                  </div>
                </div>

                {/* Generated */}
                <div className="w-1/2 flex flex-col min-h-0">
                  <div className="shrink-0 px-4 py-2 border-b border-gray-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                      <span className="text-xs text-gray-500 font-medium uppercase tracking-wider">Generated</span>
                    </div>
                    {isWorking && (
                      <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    )}
                  </div>
                  <iframe
                    srcDoc={html}
                    title="Generated"
                    className="flex-1 w-full border-0 bg-white"
                    sandbox="allow-scripts allow-same-origin"
                  />
                </div>
              </div>

              {/* Diff panel */}
              <div className="shrink-0 h-44 overflow-y-auto p-4">
                {comparing ? (
                  <div className="flex items-center gap-2 text-gray-500 text-xs">
                    <div className="w-3 h-3 border-2 border-gray-500 border-t-transparent rounded-full animate-spin" />
                    Analyzing differences...
                  </div>
                ) : diff ? (
                  <div className="grid grid-cols-4 gap-3 h-full">
                    {DIFF_CATEGORIES.map(({ key, label, color, bg }) => (
                      <div key={key} className={`rounded-lg p-3 ${bg} border border-white/5`}>
                        <p className={`text-xs font-semibold mb-2 ${color}`}>{label}</p>
                        {diff[key]?.length > 0 ? (
                          <ul className="space-y-1.5">
                            {diff[key].map((item, i) => (
                              <li key={i} className="text-xs text-gray-400 leading-relaxed">· {item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-gray-600">No issues</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-600">Diff analysis will appear here after generation.</p>
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
