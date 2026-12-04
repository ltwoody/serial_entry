'use client';
import { useEffect, useRef, useState } from 'react';
import { Bold, Italic, Underline, List, ListOrdered, Link2, RemoveFormatting, Eye, PenLine, Plus } from 'lucide-react';
import { FIELD_PATTERN, escapeHtml, fillHtml, fillText } from '@/lib/email-fields';

// The pattern is still stored as HTML with {{Column}} placeholders (same format as before),
// but users edit it visually: formatting comes from the toolbar and placeholders show as tags.

const CHIP_CLASS = 'field-chip';

function makeChip(doc: Document, name: string) {
  const chip = doc.createElement('span');
  chip.className = CHIP_CLASS;
  chip.dataset.field = name;
  chip.contentEditable = 'false';
  chip.textContent = name;
  return chip;
}

/** Stored HTML -> editor HTML: {{Column}} in text becomes a tag (attributes such as links are left alone). */
function toEditorHtml(html: string) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const walker = document.createTreeWalker(tpl.content, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
  for (const node of textNodes) {
    const text = node.data;
    if (!new RegExp(FIELD_PATTERN.source).test(text)) continue;
    const frag = document.createDocumentFragment();
    let last = 0;
    for (const m of text.matchAll(FIELD_PATTERN)) {
      frag.append(text.slice(last, m.index));
      frag.append(makeChip(document, m[1]));
      last = m.index! + m[0].length;
    }
    frag.append(text.slice(last));
    node.replaceWith(frag);
  }
  const div = document.createElement('div');
  div.append(tpl.content);
  return div.innerHTML;
}

/** Editor DOM -> stored HTML: tags go back to {{Column}}. */
function fromEditor(el: HTMLElement) {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll<HTMLElement>(`span[data-field]`).forEach((chip) => {
    chip.replaceWith(`{{${chip.dataset.field}}}`);
  });
  if (!clone.textContent?.trim()) return '';
  return clone.innerHTML;
}

const toolbarBtn =
  'inline-flex items-center justify-center w-8 h-8 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400';

export default function EmailPatternEditor({
  columns, sampleRow, subject, setSubject, body, setBody, loadKey,
}: {
  columns: string[];
  sampleRow: Record<string, unknown> | null;
  subject: string; setSubject: (v: string) => void;
  body: string; setBody: (v: string) => void;
  /** Change this to load `body` into the editor (e.g. when another pattern is selected). */
  loadKey: string;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const savedRange = useRef<Range | null>(null);
  const lastFocus = useRef<'subject' | 'body'>('body');
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const [customField, setCustomField] = useState('');
  const [isEmpty, setIsEmpty] = useState(!body);

  // Load the pattern into the editor only when a different pattern is opened, so typing never resets the caret.
  useEffect(() => {
    if (!editorRef.current) return;
    editorRef.current.innerHTML = toEditorHtml(body);
    setIsEmpty(!body);
    savedRange.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadKey, tab]);

  // Remember where the caret was in the body, so toolbar/field buttons act there.
  useEffect(() => {
    const onSelection = () => {
      const sel = window.getSelection();
      const el = editorRef.current;
      if (sel && sel.rangeCount && el && el.contains(sel.anchorNode)) savedRange.current = sel.getRangeAt(0).cloneRange();
    };
    document.addEventListener('selectionchange', onSelection);
    return () => document.removeEventListener('selectionchange', onSelection);
  }, []);

  function sync() {
    const el = editorRef.current;
    if (!el) return;
    const html = fromEditor(el);
    setIsEmpty(!html);
    setBody(html);
  }

  function restoreCaret() {
    const el = editorRef.current!;
    el.focus();
    const sel = window.getSelection()!;
    sel.removeAllRanges();
    if (savedRange.current && el.contains(savedRange.current.startContainer)) {
      sel.addRange(savedRange.current);
    } else {
      const r = document.createRange();
      r.selectNodeContents(el);
      r.collapse(false);
      sel.addRange(r);
    }
    return sel;
  }

  function format(command: string, value?: string) {
    restoreCaret();
    document.execCommand(command, false, value);
    sync();
  }

  function addLink() {
    const sel = restoreCaret();
    const range = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    const url = window.prompt('Link address (e.g. https://example.com)', 'https://');
    if (!url || url === 'https://') return;
    if (!/^(https?:\/\/|mailto:)/i.test(url)) { alert('Please enter a link starting with https:// or mailto:'); return; }
    restoreCaret();
    if (range) { sel.removeAllRanges(); sel.addRange(range); }
    if (sel.isCollapsed) document.execCommand('insertHTML', false, `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`);
    else document.execCommand('createLink', false, url);
    sync();
  }

  function insertField(name: string) {
    if (lastFocus.current === 'subject') {
      const input = subjectRef.current!;
      const start = input.selectionStart ?? subject.length;
      const end = input.selectionEnd ?? subject.length;
      const token = `{{${name}}}`;
      setSubject(subject.slice(0, start) + token + subject.slice(end));
      setTimeout(() => { input.focus(); input.setSelectionRange(start + token.length, start + token.length); }, 0);
      return;
    }
    const sel = restoreCaret();
    const range = sel.getRangeAt(0);
    range.deleteContents();
    const chip = makeChip(document, name);
    // Empty text node after the tag gives the caret somewhere to land, so typing continues right after it.
    const after = document.createTextNode('');
    range.insertNode(after);
    range.insertNode(chip);
    range.setStart(after, 0);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
    sync();
  }

  function addCustomField() {
    const name = customField.trim();
    if (!name || /[{}]/.test(name)) return;
    insertField(name);
    setCustomField('');
  }

  // Pasting from Word/web pages brings messy styling; keep only the text.
  function onPaste(e: React.ClipboardEvent) {
    e.preventDefault();
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
    sync();
  }

  // Keyboard shortcuts for the basic formats.
  function onKeyDown(e: React.KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && ['b', 'i', 'u'].includes(e.key.toLowerCase())) {
      e.preventDefault();
      format({ b: 'bold', i: 'italic', u: 'underline' }[e.key.toLowerCase()]!);
    }
  }

  const previewSample = sampleRow ?? Object.fromEntries(columns.map((c) => [c, `[${c}]`]));
  const usedFields = Array.from(new Set([...`${subject} ${body}`.matchAll(FIELD_PATTERN)].map((m) => m[1])));
  const unknownFields = columns.length ? usedFields.filter((f) => !columns.includes(f)) : [];
  const previewHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans Thai",sans-serif;font-size:14px;color:#1f2937;margin:16px;line-height:1.55}
    mark{background:#fef3c7;border-radius:4px;padding:0 3px}</style></head><body>${
      sampleRow ? fillHtml(body, sampleRow)
        : body.replace(FIELD_PATTERN, (_, c: string) => `<mark>${escapeHtml(c)}</mark>`)
    }</body></html>`;

  return (
    <div className="space-y-4">
      {/* Subject */}
      <div>
        <label htmlFor="email-subject" className="block text-xs font-medium text-gray-500 mb-1">Subject</label>
        <input
          id="email-subject"
          ref={subjectRef}
          placeholder="e.g. Your repair job is ready"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          onFocus={() => { lastFocus.current = 'subject'; }}
          className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>

      {/* Fields */}
      <div className="rounded-xl bg-blue-50/60 border border-blue-100 p-3">
        <p className="text-xs font-medium text-gray-600 mb-2">
          Insert data from your file <span className="font-normal text-gray-400">— click a field to add it where your cursor is (subject or message)</span>
        </p>
        {columns.length > 0 ? (
          <div className="flex gap-2 flex-wrap">
            {columns.map((c) => (
              <button
                key={c}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertField(c)}
                className="inline-flex items-center gap-1 text-xs bg-white text-blue-600 border border-blue-200 px-2.5 py-1 rounded-full hover:bg-blue-100 transition"
              >
                <Plus className="w-3 h-3" aria-hidden />{c}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500">Upload your Excel file in step 1 to see its columns here, or add a field by name:</p>
        )}
        <div className="flex gap-2 mt-2">
          <input
            value={customField}
            onChange={(e) => setCustomField(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomField(); } }}
            placeholder="Column name, e.g. Customer Name"
            aria-label="Custom field name"
            className="flex-1 min-w-0 text-xs border border-gray-200 bg-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={addCustomField}
            disabled={!customField.trim()}
            className="text-xs px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-gray-600 hover:border-blue-400 hover:text-blue-600 disabled:opacity-40 transition"
          >
            Add field
          </button>
        </div>
      </div>

      {/* Message */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium text-gray-500">Message</span>
          <div role="tablist" aria-label="Message view" className="inline-flex bg-gray-100 rounded-lg p-0.5 text-xs">
            {([['edit', 'Write', PenLine], ['preview', 'Preview', Eye]] as const).map(([key, label, Icon]) => (
              <button
                key={key}
                role="tab"
                aria-selected={tab === key}
                type="button"
                onClick={() => setTab(key)}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-md transition ${tab === key ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden />{label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'edit' ? (
          <div className="border border-gray-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-blue-400 bg-white">
            <div className="flex flex-wrap items-center gap-0.5 border-b border-gray-100 bg-gray-50 px-2 py-1" role="toolbar" aria-label="Formatting">
              {([
                ['bold', 'Bold (Ctrl+B)', Bold],
                ['italic', 'Italic (Ctrl+I)', Italic],
                ['underline', 'Underline (Ctrl+U)', Underline],
              ] as const).map(([cmd, label, Icon]) => (
                <button key={cmd} type="button" title={label} aria-label={label} className={toolbarBtn}
                  onMouseDown={(e) => e.preventDefault()} onClick={() => format(cmd)}>
                  <Icon className="w-4 h-4" aria-hidden />
                </button>
              ))}
              <span className="w-px h-5 bg-gray-200 mx-1" aria-hidden />
              <button type="button" title="Bulleted list" aria-label="Bulleted list" className={toolbarBtn}
                onMouseDown={(e) => e.preventDefault()} onClick={() => format('insertUnorderedList')}>
                <List className="w-4 h-4" aria-hidden />
              </button>
              <button type="button" title="Numbered list" aria-label="Numbered list" className={toolbarBtn}
                onMouseDown={(e) => e.preventDefault()} onClick={() => format('insertOrderedList')}>
                <ListOrdered className="w-4 h-4" aria-hidden />
              </button>
              <span className="w-px h-5 bg-gray-200 mx-1" aria-hidden />
              <button type="button" title="Add link" aria-label="Add link" className={toolbarBtn}
                onMouseDown={(e) => e.preventDefault()} onClick={addLink}>
                <Link2 className="w-4 h-4" aria-hidden />
              </button>
              <button type="button" title="Clear formatting" aria-label="Clear formatting" className={toolbarBtn}
                onMouseDown={(e) => e.preventDefault()} onClick={() => format('removeFormat')}>
                <RemoveFormatting className="w-4 h-4" aria-hidden />
              </button>
            </div>
            <div className="relative">
              {isEmpty && (
                <p className="absolute top-3 left-4 text-sm text-gray-400 pointer-events-none select-none">
                  Write your message here, e.g. “Dear [Customer Name], your job [Job No.] is ready…”
                </p>
              )}
              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                role="textbox"
                aria-multiline="true"
                aria-label="Email message"
                onInput={sync}
                onBlur={sync}
                onFocus={() => { lastFocus.current = 'body'; }}
                onPaste={onPaste}
                onKeyDown={onKeyDown}
                className="min-h-[200px] max-h-[480px] overflow-y-auto px-4 py-3 text-sm text-gray-800 leading-relaxed focus:outline-none
                  [&_p]:my-2 [&_hr]:my-3 [&_hr]:border-gray-200 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-blue-600 [&_a]:underline
                  [&_.field-chip]:inline-block [&_.field-chip]:bg-blue-100 [&_.field-chip]:text-blue-700 [&_.field-chip]:rounded-md
                  [&_.field-chip]:px-1.5 [&_.field-chip]:mx-0.5 [&_.field-chip]:text-[13px] [&_.field-chip]:font-medium [&_.field-chip]:select-all"
              />
            </div>
          </div>
        ) : (
          <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
            <div className="px-4 py-2 border-b border-gray-100 bg-gray-50 text-sm">
              <span className="text-gray-400">Subject: </span>
              <span className="text-gray-800 font-medium">
                {sampleRow ? fillText(subject, previewSample) : subject || <em className="text-gray-400">(empty)</em>}
              </span>
            </div>
            <iframe title="Email preview" sandbox="" srcDoc={previewHtml} className="w-full h-[320px] bg-white" />
            <p className="px-4 py-2 border-t border-gray-100 text-xs text-gray-400">
              {sampleRow ? 'Showing row 1 of your file.' : 'Upload a file in step 1 to preview with real data. Highlighted words will be replaced.'}
            </p>
          </div>
        )}

        {unknownFields.length > 0 && (
          <p className="mt-2 text-xs text-amber-600">
            Not found in your file, will be left blank: {unknownFields.join(', ')}
          </p>
        )}
      </div>
    </div>
  );
}
