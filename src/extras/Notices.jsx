import React, { useState } from 'react';
import { Pin, Trash2 } from 'lucide-react';
import { Panel, PageIntro, Pill, Empty } from './ui.jsx';

const CATEGORIES = ['All', 'Datesheet', 'Seating', 'Conduct', 'Results', 'Maintenance', 'Circular'];
const AUDIENCES = ['All staff', 'HODs', 'Invigilators', 'Deputy Controller, Admin'];
const catTone = { Datesheet: 'blue', Seating: 'blue', Conduct: 'rose', Results: 'green', Maintenance: 'amber', Circular: 'slate' };

export default function Notices({ ctx }) {
  const { role, roles, notices, setNotices, showToast } = ctx;
  const canPost = role === 'CONTROLLER' || role === 'DEPUTY' || role === 'ADMIN';
  const [filter, setFilter] = useState('All');
  const [form, setForm] = useState({ title: '', body: '', category: 'Circular', audience: 'All staff', pinned: false });
  const author = roles[role].userName;

  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) return;
    const stamp = new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    setNotices((prev) => [{ id: `N-${Date.now()}`, ...form, title: form.title.trim(), body: form.body.trim(), author, postedAt: stamp }, ...prev]);
    setForm({ title: '', body: '', category: 'Circular', audience: 'All staff', pinned: false });
    showToast('Notice posted to the board.', 'success');
  };

  const remove = (n) => {
    setNotices((prev) => prev.filter((x) => x.id !== n.id));
    showToast('Notice removed from the board.', 'info');
  };

  const visible = notices
    .filter((n) => filter === 'All' || n.category === filter)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return (
    <div className="space-y-6">
      <PageIntro title="Notice board">Circulars and instructions from the examination office. Pinned notices stay at the top.</PageIntro>

      {canPost && (
        <Panel title="Post a notice" subtitle={`Posting as ${author}`}>
          <form onSubmit={submit} className="form-grid">
            <label className="field span-2">
              <span>Title</span>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="What should staff know?" />
            </label>
            <label className="field span-2">
              <span>Details</span>
              <textarea rows={3} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Add the instruction, deadline or change." />
            </label>
            <label className="field">
              <span>Category</span>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Audience</span>
              <select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
                {AUDIENCES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="check span-2">
              <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} />
              <span>Pin this notice to the top</span>
            </label>
            <div className="span-2"><button type="submit" className="btn btn-primary">Post notice</button></div>
          </form>
        </Panel>
      )}

      <div className="chips" role="tablist" aria-label="Notice category">
        {CATEGORIES.map((c) => (
          <button key={c} type="button" role="tab" aria-selected={filter === c} className={filter === c ? 'is-active' : ''} onClick={() => setFilter(c)}>{c}</button>
        ))}
      </div>

      {visible.length === 0 ? (
        <Panel><Empty title="No notices in this category" hint="Choose another category or post a new notice." /></Panel>
      ) : (
        <div className="space-y-3">
          {visible.map((n) => (
            <article key={n.id} className="notice">
              <header>
                <div className="notice-meta">
                  {n.pinned && <Pin size={14} aria-label="Pinned" />}
                  <Pill tone={catTone[n.category] || 'slate'}>{n.category}</Pill>
                  <span>For {n.audience}</span>
                </div>
                {canPost && (
                  <button type="button" className="icon-btn" onClick={() => remove(n)} aria-label={`Remove notice: ${n.title}`}><Trash2 size={15} /></button>
                )}
              </header>
              <h3>{n.title}</h3>
              <p>{n.body}</p>
              <footer>{n.author} · {n.postedAt}</footer>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
