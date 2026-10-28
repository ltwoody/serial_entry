'use client';
import { useState, useEffect, useRef } from 'react';

interface Pattern { id: number; name: string; subject: string; body: string; }
type SendResult = { row: number; email: string; status: 'sent' | 'error'; error?: string };

export default function EmailTrackingPage() {
  // File & data
  const [file, setFile] = useState<File | null>(null);
  const [columns, setColumns] = useState<string[]>([]);
  const [rowCount, setRowCount] = useState(0);
  const [emailColumn, setEmailColumn] = useState('');

  // Patterns
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [selectedPattern, setSelectedPattern] = useState<Pattern | null>(null);
  const [showPatternEditor, setShowPatternEditor] = useState(false);
  const [patternName, setPatternName] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  // Sending
  const [sending, setSending] = useState(false);
  const [results, setResults] = useState<SendResult[]>([]);
  const [total, setTotal] = useState(0);
  const [done, setDone] = useState(false);

  const bodyRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { fetchPatterns(); }, []);

  async function fetchPatterns() {
    const res = await fetch('/api/email-patterns');
    setPatterns(await res.json());
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setDone(false);

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const { read, utils } = await import('xlsx');
      const wb = read(ev.target?.result, { type: 'array', cellDates: true });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = utils.sheet_to_json<Record<string, unknown>>(ws);
      setRowCount(rows.length);
      setColumns(rows.length > 0 ? Object.keys(rows[0]) : []);
      setEmailColumn('');
    };
    reader.readAsArrayBuffer(f);
  }

  function insertColumn(col: string) {
    const ta = bodyRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const newBody = body.substring(0, start) + `{{${col}}}` + body.substring(end);
    setBody(newBody);
    setTimeout(() => { ta.focus(); ta.setSelectionRange(start + col.length + 4, start + col.length + 4); }, 0);
  }

  function applyPattern(p: Pattern) {
    setSelectedPattern(p);
    setSubject(p.subject);
    setBody(p.body);
    setShowPatternEditor(false);
  }

  async function savePattern() {
    if (!patternName || !subject || !body) return;
    const res = await fetch('/api/email-patterns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: patternName, subject, body }),
    });
    if (res.ok) {
      await fetchPatterns();
      setPatternName('');
      setShowPatternEditor(false);
    } else {
      const d = await res.json();
      alert(d.message);
    }
  }

  async function deletePattern(id: number) {
    await fetch('/api/email-patterns', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    if (selectedPattern?.id === id) { setSelectedPattern(null); setSubject(''); setBody(''); }
    await fetchPatterns();
  }

  async function handleSend() {
    if (!file || !subject || !body || !emailColumn) return;
    setSending(true);
    setResults([]);
    setTotal(0);
    setDone(false);

    const fd = new FormData();
    fd.append('file', file);
    fd.append('subject', subject);
    fd.append('body', body);
    fd.append('emailColumn', emailColumn);

    const res = await fetch('/api/send-email', { method: 'POST', body: fd });
    const reader = res.body!.getReader();
    const dec = new TextDecoder();
    let buf = '';

    while (true) {
      const { value, done: streamDone } = await reader.read();
      if (streamDone) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.trim()) continue;
        const msg = JSON.parse(line);
        if (msg.type === 'total') setTotal(msg.total);
        else if (msg.type === 'result') setResults((prev) => [...prev, msg]);
        else if (msg.type === 'done') { setDone(true); setSending(false); setFile(null); }
      }
    }
  }

  const errors = results.filter((r) => r.status === 'error');
  const sent = results.filter((r) => r.status === 'sent');

  return (
    <div className="min-h-screen bg-gray-50 pt-20 pb-12 px-4">
      <div className="max-w-4xl mx-auto space-y-6">

        <div className="text-center">
          <h1 className="text-3xl font-semibold text-gray-800 tracking-tight">Email Tracking Sent</h1>
          <p className="text-gray-400 mt-1 text-sm">Upload a spreadsheet and send personalized emails</p>
        </div>

        {/* Step 1 - Upload */}
        <Section title="1. Upload File">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-2xl p-10 cursor-pointer hover:border-blue-400 transition bg-white">
            <svg className="w-10 h-10 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            <span className="text-sm text-gray-400">{file ? file.name : 'Click to upload .xlsx file'}</span>
            <input type="file" accept=".xlsx" className="hidden" onChange={handleFileChange} />
          </label>

          {columns.length > 0 && (
            <div className="mt-4 space-y-3">
              <div className="flex gap-3 flex-wrap">
                <div className="text-sm text-gray-500 bg-blue-50 px-3 py-1 rounded-full">{rowCount} rows</div>
                {columns.map((c) => (
                  <span key={c} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">{c}</span>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <label className="text-sm text-gray-600 font-medium">Email column:</label>
                <select
                  value={emailColumn}
                  onChange={(e) => setEmailColumn(e.target.value)}
                  className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
                >
                  <option value="">— select —</option>
                  {columns.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
          )}
        </Section>

        {/* Step 2 - Pattern */}
        <Section title="2. Email Pattern">
          <div className="flex gap-2 flex-wrap mb-4">
            {patterns.length === 0 && !showPatternEditor && (
              <p className="text-sm text-amber-500">No patterns yet — create one below before sending.</p>
            )}
            {patterns.map((p) => (
              <div key={p.id} className={`flex items-center gap-1 px-3 py-1.5 rounded-full border text-sm cursor-pointer transition ${selectedPattern?.id === p.id ? 'bg-blue-500 text-white border-blue-500' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400'}`}>
                <span onClick={() => applyPattern(p)}>{p.name}</span>
                <button onClick={() => deletePattern(p.id)} className="ml-1 opacity-60 hover:opacity-100 text-xs">✕</button>
              </div>
            ))}
            <button
              onClick={() => setShowPatternEditor(!showPatternEditor)}
              className="px-3 py-1.5 rounded-full border border-dashed border-gray-300 text-sm text-gray-400 hover:border-blue-400 hover:text-blue-400 transition"
            >
              + New Pattern
            </button>
          </div>

          {showPatternEditor && (
            <div className="bg-gray-50 rounded-2xl p-4 space-y-3 border border-gray-100">
              <input
                placeholder="Pattern name"
                value={patternName}
                onChange={(e) => setPatternName(e.target.value)}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <SubjectAndBody columns={columns} subject={subject} setSubject={setSubject} body={body} setBody={setBody} bodyRef={bodyRef} insertColumn={insertColumn} />
              <button onClick={savePattern} className="bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium px-5 py-2 rounded-lg transition">
                Save Pattern
              </button>
            </div>
          )}

          {selectedPattern && !showPatternEditor && (
            <SubjectAndBody columns={columns} subject={subject} setSubject={setSubject} body={body} setBody={setBody} bodyRef={bodyRef} insertColumn={insertColumn} />
          )}
        </Section>

        {/* Step 3 - Send */}
        <Section title="3. Send">
          <button
            onClick={handleSend}
            disabled={sending || !file || !subject || !body || !emailColumn || patterns.length === 0}
            className="w-full py-3 rounded-2xl bg-gray-800 text-white font-semibold text-sm hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition"
          >
            {sending ? 'Sending...' : 'Send Emails'}
          </button>

          {(sending || done) && total > 0 && (
            <div className="mt-4 space-y-3">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>{results.length} / {total} processed</span>
                <span>{sent.length} sent · {errors.length} failed</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all duration-300 rounded-full"
                  style={{ width: `${Math.round((results.length / total) * 100)}%` }}
                />
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {results.map((r) => (
                  <div key={r.row} className={`flex items-center gap-3 px-3 py-1.5 rounded-lg text-xs ${r.status === 'sent' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                    <span className="font-medium w-12">Row {r.row}</span>
                    <span className="flex-1 truncate">{r.email || 'no email'}</span>
                    <span>{r.status === 'sent' ? '✓ sent' : `✗ ${r.error}`}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Section>

        {/* Results summary */}
        {done && (
          <Section title="Results">
            <div className="flex gap-4 mb-4">
              <div className="flex-1 bg-green-50 rounded-2xl p-4 text-center">
                <div className="text-2xl font-semibold text-green-600">{sent.length}</div>
                <div className="text-xs text-gray-400 mt-1">Sent</div>
              </div>
              <div className="flex-1 bg-red-50 rounded-2xl p-4 text-center">
                <div className="text-2xl font-semibold text-red-500">{errors.length}</div>
                <div className="text-xs text-gray-400 mt-1">Failed</div>
              </div>
            </div>
            {errors.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-600">Failed rows — fix and re-upload:</p>
                {errors.map((r) => (
                  <div key={r.row} className="flex items-start gap-3 bg-red-50 rounded-xl px-4 py-2 text-sm">
                    <span className="text-red-400 font-medium">Row {r.row}</span>
                    <span className="text-gray-500">{r.email || 'no email'}</span>
                    <span className="text-red-400 ml-auto text-xs">{r.error}</span>
                  </div>
                ))}
              </div>
            )}
          </Section>
        )}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
      <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-4">{title}</h2>
      {children}
    </div>
  );
}

function SubjectAndBody({ columns, subject, setSubject, body, setBody, bodyRef, insertColumn }: {
  columns: string[];
  subject: string; setSubject: (v: string) => void;
  body: string; setBody: (v: string) => void;
  bodyRef: React.RefObject<HTMLTextAreaElement | null>;
  insertColumn: (col: string) => void;
}) {
  return (
    <div className="space-y-3">
      <input
        placeholder="Subject — use {{column}} for dynamic values"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
      />
      {columns.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          <span className="text-xs text-gray-400 self-center">Insert column into body:</span>
          {columns.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => insertColumn(c)}
              className="text-xs bg-blue-50 text-blue-500 px-2 py-1 rounded-full hover:bg-blue-100 transition"
            >
              {c}
            </button>
          ))}
        </div>
      )}
      <textarea
        ref={bodyRef}
        placeholder="Email body (HTML supported). Click column buttons above to insert values."
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={8}
        className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 font-mono resize-y"
      />
    </div>
  );
}
