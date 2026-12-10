import { ArrowRight, Check, Mail, ShieldCheck, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

export default function TeamManagement() {
  const { role, session, user } = useAuth();
  const isSuperAdmin = role === 'SUPER_ADMIN';
  const [facilities, setFacilities] = useState<{ id: string; name: string }[]>([]);
  const [collectors, setCollectors] = useState<{ id: string; email: string; full_name: string; facility_id: string }[]>([]);
  const [loadingCollectors, setLoadingCollectors] = useState(true);
  const [collectorError, setCollectorError] = useState('');
  const [facilityId, setFacilityId] = useState('');
  const [facilityError, setFacilityError] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [invitedEmail, setInvitedEmail] = useState('');

  useEffect(() => {
    if (!isSuperAdmin || !session?.access_token) return;
    let active = true;
    api.get('/admin/facilities', { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(({ data }) => { if (active) { const rows = Array.isArray(data) ? data : []; setFacilities(rows); setFacilityId(rows[0]?.id ?? ''); } })
      .catch(() => { if (active) setFacilityError('Facilities could not be loaded. Refresh and try again.'); });
    return () => { active = false; };
  }, [isSuperAdmin, session?.access_token]);

  useEffect(() => {
    if (!session?.access_token) { setCollectorError('Sign in to view collector accounts.'); setLoadingCollectors(false); return; }
    let active = true;
    api.get('/team/collectors', { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(({ data }) => { if (active) setCollectors(Array.isArray(data) ? data : []); })
      .catch(() => { if (active) setCollectorError('Collector accounts could not be loaded. Check the RAMP API connection and retry.'); })
      .finally(() => { if (active) setLoadingCollectors(false); });
    return () => { active = false; };
  }, [session?.access_token]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(''); setInvitedEmail(''); setSubmitting(true);
    try {
      if (!session?.access_token) throw new Error('Your session expired. Sign in again and retry.');
      const { data } = await api.post('/team/collectors', { full_name: fullName.trim(), email: email.trim(), ...(isSuperAdmin ? { facility_id: facilityId } : {}) }, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      setCollectors((current) => [...current, data.collector].sort((a, b) => a.full_name.localeCompare(b.full_name)));
      setInvitedEmail(data.collector.email);
      setFullName(''); setEmail('');
    } catch (cause: any) {
      setError(cause.response?.data?.error ?? cause.message ?? 'The invitation could not be sent. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return <div className="team-page">
    <section className="page-heading-row">
      <div><div className="eyebrow"><Users size={14} /> TEAM ACCESS</div><h1>Collectors</h1><p>Invite field staff to log incoming materials for your facility.</p></div>
    </section>
    <div className="team-content-grid">
      <section className="panel team-invite-panel">
        <div className="form-panel-title"><span className="form-title-icon"><Mail size={19} /></span><div><h2>Invite a collector</h2><p>We’ll email them a secure link to finish setting up their account.</p></div></div>
        {invitedEmail && <div className="success-banner" role="status"><Check size={18} /><div><strong>Invitation sent</strong><span>A setup link was sent to {invitedEmail}.</span></div></div>}
      {(error || facilityError || collectorError) && <div className="inline-alert" role="alert"><ShieldCheck size={17} /><span>{error || facilityError || collectorError}</span></div>}
        <form className="team-invite-form" onSubmit={(event) => void submit(event)}>
          {isSuperAdmin && <label className="form-field"><span>Facility <b>*</b></span><select required value={facilityId} disabled={!facilities.length} onChange={(event) => setFacilityId(event.target.value)}><option value="">Select a facility</option>{facilities.map((facility) => <option key={facility.id} value={facility.id}>{facility.name}</option>)}</select></label>}
          <label className="form-field"><span>Collector’s full name <b>*</b></span><input autoComplete="name" maxLength={120} required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="e.g. Alex Rivera" /></label>
          <label className="form-field"><span>Email address <b>*</b></span><input autoComplete="email" maxLength={254} required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="alex@company.com" /></label>
          <div className="team-role-summary"><span className="team-role-icon"><Users size={16} /></span><span><strong>Collector access</strong><small>{isSuperAdmin ? 'Assigned to the selected facility' : 'Assigned to your facility'} · Can submit incoming intake entries</small></span><span className="team-role-badge">COLLECTOR</span></div>
          <button className="button button-primary" type="submit" disabled={submitting || loadingCollectors || (isSuperAdmin && !facilityId)}>{submitting ? 'Sending invitation…' : 'Send invitation'}{!submitting && <ArrowRight size={16} />}</button>
        </form>
      </section>
      <aside className="team-side-card"><span className="team-side-icon"><ShieldCheck size={20} /></span><h2>Access stays scoped</h2><p>New accounts receive the Collector role and are assigned to {isSuperAdmin ? 'the selected facility' : 'your facility'} automatically. Collectors can record incoming material intake but can’t access manager or buyer workspaces.</p><div className="team-side-note"><Mail size={15} /><span>Invite links are delivered through your Supabase Auth email settings.</span></div></aside>
    </div>
    <section className="panel inventory-table-panel"><div className="inventory-toolbar"><div><h2>Collectors</h2><p>{loadingCollectors ? 'Loading collector accounts…' : `${collectors.length} collector ${collectors.length === 1 ? 'account' : 'accounts'}${isSuperAdmin ? ' across facilities' : ' at your facility'}`}</p></div></div>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>Name</th><th>Email</th><th>Facility</th></tr></thead><tbody>{collectors.map((collector) => <tr key={collector.id}><td><strong>{collector.full_name}</strong></td><td>{collector.email}</td><td>{facilities.find((facility) => facility.id === collector.facility_id)?.name ?? (isSuperAdmin ? '—' : String(user?.app_metadata?.facility_name ?? 'Your facility'))}</td></tr>)}{loadingCollectors && <tr><td colSpan={3}><div className="table-state"><span className="startup-loader" />Loading collectors…</div></td></tr>}{!loadingCollectors && collectors.length === 0 && <tr><td colSpan={3}><div className="empty-state"><span className="empty-icon"><Users size={21} /></span><strong>No collectors yet</strong><p>Invited collectors will appear here.</p></div></td></tr>}</tbody></table></div>
    </section>
  </div>;
}
