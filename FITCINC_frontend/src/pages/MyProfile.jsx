import { useEffect, useState } from 'react';


const TRAINER_USER_ID = '11111111-1111-1111-1111-111111111111';

const empty = {
  specialization: '',
  experienceYears: '',
  sessionFee: '',
  location: '',
  bio: '',
  certification: '',
  photoUrl: '',
};

function Field({ label, children }) {
  return (
    <div>
      <div className="meta">{label}</div>
      {children}
    </div>
  );
}

export default function MyProfile() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function fillForm(p) {
    setForm({
      specialization: p.specialization ?? '',
      experienceYears: String(p.experienceYears ?? ''),
      sessionFee: String(p.sessionFee ?? ''),
      location: p.location ?? '',
      bio: p.bio ?? '',
      certification: p.certification ?? '',
      photoUrl: p.photoUrl ?? '',
    });
  }

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/trainers/by-user/${TRAINER_USER_ID}`);
        if (res.ok) {
          const p = await res.json();
          setProfile(p);
          fillForm(p);
        } else if (res.status !== 404) {
          throw new Error('Request failed');
        }
      } catch {
        setError('Could not load your profile');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function save() {
    setMessage('');
    setError('');
    if (!form.specialization.trim() || !form.location.trim() || form.experienceYears === '' || form.sessionFee === '') {
      setError('Please fill in specialization, experience, fee and location');
      return;
    }
    const body = {
      specialization: form.specialization.trim(),
      experienceYears: Number(form.experienceYears),
      sessionFee: Number(form.sessionFee),
      location: form.location.trim(),
      bio: form.bio.trim(),
      certification: form.certification.trim(),
    };
    if (form.photoUrl.trim()) body.photoUrl = form.photoUrl.trim();

    setSaving(true);
    try {
      const url = profile
        ? `/api/trainers/${profile.id}?userId=${TRAINER_USER_ID}`
        : `/api/trainers?userId=${TRAINER_USER_ID}`;
      const res = await fetch(url, {
        method: profile ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Request failed');
      const saved = await res.json();
      setProfile(saved);
      setMessage(profile ? 'Profile updated' : 'Profile created. An admin will verify it.');
    } catch {
      setError('Could not save your profile');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="brand">
        FITSYNC<small>Trainer Portal &middot; My Profile</small>
      </div>

      {loading && <div className="msg">Loading...</div>}

      {!loading && (
        <>
          <h2>{profile ? 'Edit your profile' : 'Create your trainer profile'}</h2>
          {profile && (
            <span className="pill">
              {profile.isVerified ? 'VERIFIED' : 'PENDING ADMIN VERIFICATION'}
            </span>
          )}

          <div className="form">
            <Field label="Specialization">
              <input value={form.specialization} onChange={set('specialization')} placeholder="e.g. Boxing" />
            </Field>
            <Field label="Years of experience">
              <input type="number" min="0" value={form.experienceYears} onChange={set('experienceYears')} />
            </Field>
            <Field label="Session fee (Rs.)">
              <input type="number" min="0" value={form.sessionFee} onChange={set('sessionFee')} />
            </Field>
            <Field label="Location">
              <input value={form.location} onChange={set('location')} placeholder="e.g. Galle" />
            </Field>
            <Field label="Certification">
              <input value={form.certification} onChange={set('certification')} />
            </Field>
            <Field label="Photo link (optional)">
              <input value={form.photoUrl} onChange={set('photoUrl')} placeholder="https://..." />
            </Field>
            <Field label="About you">
              <textarea rows="3" value={form.bio} onChange={set('bio')} />
            </Field>

            {error && <div className="form-error">{error}</div>}
            {message && <div className="thanks">{message}</div>}

            <div className="actions">
              <button className="btn solid" onClick={save} disabled={saving}>
                {saving ? 'Saving...' : profile ? 'Save changes' : 'Create profile'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}