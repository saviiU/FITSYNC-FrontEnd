import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';


const TRAINER_ID = '11111111-1111-1111-1111-111111111111';

const DAY_MS = 24 * 60 * 60 * 1000;

function isEditable(iso) {
  return Date.now() - new Date(iso).getTime() < DAY_MS;
}

function dateLabel(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function EditForm({ note, onSaved, onCancel }) {
  const [form, setForm] = useState({
    title: note.title ?? '',
    durationMin: note.durationMin ? String(note.durationMin) : '',
    notes: note.notes ?? '',
    isPersonalRecord: Boolean(note.isPersonalRecord),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) =>
    setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function submit() {
    if (!form.notes.trim()) {
      setError('Please write a note');
      return;
    }
    const body = {
      notes: form.notes.trim(),
      isPersonalRecord: form.isPersonalRecord,
    };
    if (form.title.trim()) body.title = form.title.trim();
    if (form.durationMin) body.durationMin = Number(form.durationMin);

    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/session-notes/${note.id}?trainerId=${TRAINER_ID}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.status === 403) {
        setError('This note is locked (24 hours have passed)');
        return;
      }
      if (!res.ok) throw new Error('Request failed');
      onSaved(await res.json());
    } catch {
      setError('Could not save the note');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="form">
      <input placeholder="Session title" value={form.title} onChange={set('title')} />
      <input
        type="number"
        placeholder="Duration (minutes)"
        value={form.durationMin}
        onChange={set('durationMin')}
      />
      <textarea rows="3" value={form.notes} onChange={set('notes')} />
      <label>
        <input type="checkbox" checked={form.isPersonalRecord} onChange={set('isPersonalRecord')} />
        Personal record (PR)
      </label>
      {error && <div className="form-error">{error}</div>}
      <div className="actions">
        <button className="btn ghost" onClick={onCancel}>Cancel</button>
        <button className="btn solid" onClick={submit} disabled={saving}>
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </div>
    </div>
  );
}

export default function ClientHistory() {
  const { clientId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const name = state?.name ?? 'Client';

  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/session-notes/client/${clientId}`);
        if (!res.ok) throw new Error('Request failed');
        const all = await res.json();
        setNotes(all.filter((n) => n.trainerId === TRAINER_ID));
      } catch {
        setError('Could not load the history');
      } finally {
        setLoading(false);
      }
    })();
  }, [clientId]);

  return (
    <div>
      <button className="back" onClick={() => navigate('/clients')}>&larr; Back</button>
      <div className="hero">{name}</div>
      <div className="sub">Session history and your coaching notes</div>

      {loading && <div className="msg">Loading...</div>}
      {error && <div className="msg">{error}</div>}
      {!loading && !error && notes.length === 0 && (
        <div className="msg">No notes for this client yet</div>
      )}

      {notes.map((n) => (
        <div className="wk" key={n.id}>
          <div className="wk-top">
            <div className="grow">
              <div className="tags">
                <span className="tag-day">{dateLabel(n.createdAt)}</span>
                {n.isPersonalRecord && <span className="tag-pr">PR Made</span>}
              </div>
              <div className="wk-title">{n.title}</div>
            </div>
            {n.durationMin && <span className="dur">{n.durationMin} min</span>}
          </div>

          {editing === n.id ? (
            <EditForm
              note={n}
              onCancel={() => setEditing(null)}
              onSaved={(saved) => {
                setNotes(notes.map((x) => (x.id === saved.id ? { ...x, ...saved } : x)));
                setEditing(null);
              }}
            />
          ) : (
            <>
              <div className="quote">&ldquo;{n.notes}&rdquo;</div>
              {isEditable(n.createdAt) ? (
                <div className="actions" style={{ marginTop: 10 }}>
                  <button className="btn ghost" onClick={() => setEditing(n.id)}>
                    Edit note
                  </button>
                </div>
              ) : (
                <div className="locked">Locked (notes can be edited for 24 hours)</div>
              )}
            </>
          )}
        </div>
      ))}
    </div>
  );
}