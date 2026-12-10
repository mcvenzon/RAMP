import { AlertCircle, ArrowRight, Check, Mail, ShieldCheck, UserCog } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

interface Facility { id: string; name: string; }
interface Manager { id: string; email: string; full_name: string; facility_id: string; }

export default function ManagerCreationView() {
  const { session } = useAuth();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [loadingFacilities, setLoadingFacilities] = useState(true);
  const [loadingManagers, setLoadingManagers] = useState(true);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    if (!session?.access_token) { setError('Sign in as a super admin to create managers.'); setLoadingFacilities(false); setLoadingManagers(false); return; }
    const headers = { Authorization: `Bearer ${session.access_token}` };
    Promise.all([api.get('/admin/facilities', { headers }), api.get('/admin/managers', { headers })])
      .then(([facilityResponse, managerResponse]) => {
        if (!active) return;
        const rows = Array.isArray(facilityResponse.data) ? facilityResponse.data : [];
        setFacilities(rows); setFacilityId(rows[0]?.id ?? '');
        setManagers(Array.isArray(managerResponse.data) ? managerResponse.data : []);
      })
      .catch(() => { if (active) setError('Facilities and managers could not be loaded. Check the RAMP API connection and retry.'); })
      .finally(() => { if (active) { setLoadingFacilities(false); setLoadingManagers(false); } });
    return () => { active = false; };
  }, [session?.access_token]);

  const createManager = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      if (!session?.access_token) throw new Error('Sign in as a super admin to continue.');
      const { data } = await api.post('/admin/managers', { full_name: fullName.trim(), email: email.trim(), facility_id: facilityId }, { headers: { Authorization: `Bearer ${session.access_token}` } });
      setManagers((current) => [...current, data.manager].sort((a, b) => a.full_name.localeCompare(b.full_name)));
      setNotice(`Manager invitation sent to ${data.manager.email}.`); setFullName(''); setEmail('');
    } catch (cause: any) {
      setError(cause.response?.data?.error ?? cause.message ?? 'The manager could not be created. Try again.');
    } finally { setSaving(false); }
  };

  return <div className="team-page">
    <section className="page-heading-row"><div><div className="eyebrow"><UserCog size={14} /> MANAGER ACCESS</div><h1>Create a manager</h1><p>Invite a manager and assign their facility.</p></div></section>
    {error && <div className="inline-alert" role="alert"><AlertCircle size={17} />{error}</div>}
    {notice && <div className="success-banner" role="status"><Check size={18} /><div><strong>Invitation sent</strong><span>{notice}</span></div></div>}
    <div className="team-content-grid">
      <section className="panel team-invite-panel">
        <div className="form-panel-title"><span className="form-title-icon"><Mail size={19} /></span><div><h2>New manager account</h2><p>We’ll email a secure link to finish setting up the account.</p></div></div>
        <form className="team-invite-form" onSubmit={(event) => void createManager(event)}>
          <label className="form-field"><span>Full name <b>*</b></span><input autoComplete="name" required minLength={2} maxLength={120} value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="e.g. Alex Rivera" /></label>
          <label className="form-field"><span>Email address <b>*</b></span><input autoComplete="email" required type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="alex@company.com" /></label>
          <label className="form-field"><span>Facility <b>*</b></span><select required value={facilityId} disabled={loadingFacilities || facilities.length === 0} onChange={(event) => setFacilityId(event.target.value)}><option value="">{loadingFacilities ? 'Loading facilities…' : 'Select a facility'}</option>{facilities.map((facility) => <option key={facility.id} value={facility.id}>{facility.name}</option>)}</select></label>
          <button className="button button-primary" type="submit" disabled={saving || loadingFacilities || loadingManagers || facilities.length === 0}>{saving ? 'Creating…' : 'Create manager'}<ArrowRight size={16} /></button>
        </form>
      </section>
      <aside className="team-side-card"><span className="team-side-icon"><ShieldCheck size={20} /></span><h2>Manager access</h2><p>The account is assigned the Manager role and scoped to the selected facility. Managers can access facility operations and invite collectors for their facility.</p><div className="team-side-note"><Mail size={15} /><span>Invitations are delivered through your Supabase Auth email settings.</span></div></aside>
    </div>
    <section className="panel inventory-table-panel"><div className="inventory-toolbar"><div><h2>Managers</h2><p>{loadingManagers ? 'Loading manager accounts…' : `${managers.length} manager ${managers.length === 1 ? 'account' : 'accounts'}`}</p></div></div>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>Name</th><th>Email</th><th>Facility</th></tr></thead><tbody>{managers.map((manager) => <tr key={manager.id}><td><strong>{manager.full_name}</strong></td><td>{manager.email}</td><td>{facilities.find((facility) => facility.id === manager.facility_id)?.name ?? '—'}</td></tr>)}{loadingManagers && <tr><td colSpan={3}><div className="table-state"><span className="startup-loader" />Loading managers…</div></td></tr>}{!loadingManagers && managers.length === 0 && <tr><td colSpan={3}><div className="empty-state"><span className="empty-icon"><UserCog size={21} /></span><strong>No managers yet</strong><p>Create the first manager above.</p></div></td></tr>}</tbody></table></div>
    </section>
  </div>;
}
