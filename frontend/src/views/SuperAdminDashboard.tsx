import { AlertCircle, ArrowRight, Building2, Check, ShieldCheck, UserCog } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

interface Facility { id: string; name: string; address: string | null; contact_phone: string | null; created_at: string; }
interface Manager { id: string; email: string; full_name: string; facility_id: string | null; }

export default function SuperAdminDashboard() {
  const { session } = useAuth();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [loading, setLoading] = useState(true);
  const [managersLoading, setManagersLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [facilityName, setFacilityName] = useState('');
  const [address, setAddress] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [facilityId, setFacilityId] = useState('');
  const [managerId, setManagerId] = useState('');
  const [managerSearch, setManagerSearch] = useState('');
  const [managerDropdownOpen, setManagerDropdownOpen] = useState(false);
  const [activeManagerIndex, setActiveManagerIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    if (!session?.access_token) { setLoadError('Sign in as a super admin to manage facilities.'); setLoading(false); return; }
    const headers = { Authorization: `Bearer ${session.access_token}` };
    Promise.all([api.get('/admin/facilities', { headers }), api.get('/admin/managers', { headers })])
      .then(([facilityResponse, managerResponse]) => {
        if (!active) return;
        const facilityRows = Array.isArray(facilityResponse.data) ? facilityResponse.data : [];
        setFacilities(facilityRows); setFacilityId(facilityRows[0]?.id ?? '');
        setManagers(Array.isArray(managerResponse.data) ? managerResponse.data : []);
      })
      .catch(() => { if (active) setLoadError('Facilities and manager accounts could not be loaded. Check the RAMP API connection and retry.'); })
      .finally(() => { if (active) { setLoading(false); setManagersLoading(false); } });
    return () => { active = false; };
  }, [session?.access_token]);

  const matchingManagers = managers.filter((manager) => {
    const facilityName = facilities.find((facility) => facility.id === manager.facility_id)?.name ?? '';
    const query = managerSearch.trim().toLowerCase();
    return `${manager.full_name} ${manager.email} ${facilityName}`.toLowerCase().includes(query);
  });
  const chooseManager = (manager: Manager) => {
    setManagerId(manager.id);
    setManagerSearch(`${manager.full_name} · ${manager.email}`);
    setManagerDropdownOpen(false);
  };

  const createFacility = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      if (!session?.access_token) throw new Error('Sign in as a super admin to continue.');
      const { data } = await api.post('/admin/facilities', { name: facilityName.trim(), address: address.trim(), contact_phone: contactPhone.trim() }, { headers: { Authorization: `Bearer ${session.access_token}` } });
      setFacilities((current) => [...current, data].sort((a, b) => a.name.localeCompare(b.name)));
      setFacilityId(data.id); setFacilityName(''); setAddress(''); setContactPhone(''); setNotice(`${data.name} was added.`);
    } catch (cause: any) { setError(cause.response?.data?.error ?? cause.message ?? 'The facility could not be added. Try again.'); }
    finally { setSaving(false); }
  };

  const assignManager = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      if (!session?.access_token) throw new Error('Sign in as a super admin to continue.');
      if (!managerId) throw new Error('Choose a manager from the filtered results.');
      const { data } = await api.post('/admin/managers/assign', { manager_id: managerId, facility_id: facilityId }, { headers: { Authorization: `Bearer ${session.access_token}` } });
      setManagers((current) => current.map((manager) => manager.id === managerId ? { ...manager, facility_id: data.manager.facility_id } : manager));
      setManagerId(''); setManagerSearch(''); setNotice(`${data.manager.full_name || data.manager.email} is assigned to ${data.manager.facility_name}.`);
    } catch (cause: any) { setError(cause.response?.data?.error ?? cause.message ?? 'The manager could not be assigned. Try again.'); }
    finally { setSaving(false); }
  };

  return <div className="team-page">
    <section className="page-heading-row"><div><div className="eyebrow"><ShieldCheck size={14} /> PLATFORM ADMINISTRATION</div><h1>Facilities and access</h1><p>Create facilities and assign existing manager accounts.</p></div></section>
    {(loadError || error) && <div className="inline-alert" role="alert"><AlertCircle size={17} />{loadError || error}</div>}
    {notice && <div className="success-banner" role="status"><Check size={18} /><div><strong>Saved</strong><span>{notice}</span></div></div>}
    <div className="team-content-grid">
      <section className="panel team-invite-panel">
        <div className="form-panel-title"><span className="form-title-icon"><Building2 size={19} /></span><div><h2>Add a facility</h2><p>Create a facility record for the RAMP network.</p></div></div>
        <form className="team-invite-form" onSubmit={(event) => void createFacility(event)}>
          <label className="form-field"><span>Facility name <b>*</b></span><input required minLength={2} maxLength={120} value={facilityName} onChange={(event) => setFacilityName(event.target.value)} placeholder="e.g. Northside Recovery Facility" /></label>
          <label className="form-field"><span>Address</span><input maxLength={250} value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Street, city" /></label>
          <label className="form-field"><span>Contact phone</span><input type="tel" maxLength={40} value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} placeholder="Optional" /></label>
          <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Create facility'}<ArrowRight size={16} /></button>
        </form>
      </section>
      <section className="panel team-invite-panel">
        <div className="form-panel-title"><span className="form-title-icon"><UserCog size={19} /></span><div><h2>Assign a manager</h2><p>Assign an existing manager account to a facility.</p></div></div>
        <form className="team-invite-form" onSubmit={(event) => void assignManager(event)}>
          <label className="form-field"><span>Manager <b>*</b></span><div className="manager-combobox"><input role="combobox" aria-autocomplete="list" aria-expanded={managerDropdownOpen} aria-controls="manager-options" aria-activedescendant={managerDropdownOpen && matchingManagers[activeManagerIndex] ? `manager-option-${matchingManagers[activeManagerIndex].id}` : undefined} required value={managerSearch} disabled={managersLoading || managers.length === 0} onFocus={() => setManagerDropdownOpen(true)} onChange={(event) => { setManagerId(''); setManagerSearch(event.target.value); setActiveManagerIndex(0); setManagerDropdownOpen(true); }} onKeyDown={(event) => { if (event.key === 'ArrowDown') { event.preventDefault(); setManagerDropdownOpen(true); setActiveManagerIndex((index) => Math.min(index + 1, matchingManagers.length - 1)); } else if (event.key === 'ArrowUp') { event.preventDefault(); setActiveManagerIndex((index) => Math.max(index - 1, 0)); } else if (event.key === 'Enter' && managerDropdownOpen && matchingManagers[activeManagerIndex]) { event.preventDefault(); chooseManager(matchingManagers[activeManagerIndex]); } else if (event.key === 'Escape') setManagerDropdownOpen(false); }} placeholder={managersLoading ? 'Loading managers…' : managers.length ? 'Type a name or email to search' : 'No manager accounts available'} />{managerDropdownOpen && !managersLoading && managers.length > 0 && <div className="manager-options" id="manager-options" role="listbox" aria-label="Manager accounts">{matchingManagers.length ? matchingManagers.map((manager, index) => { const currentFacility = facilities.find((facility) => facility.id === manager.facility_id)?.name; return <button className={`manager-option ${index === activeManagerIndex ? 'active' : ''}`} id={`manager-option-${manager.id}`} type="button" role="option" aria-selected={manager.id === managerId} key={manager.id} onMouseDown={(event) => event.preventDefault()} onClick={() => chooseManager(manager)}><strong>{manager.full_name}</strong><small>{manager.email} · {currentFacility ? `Currently assigned to ${currentFacility}` : 'Unassigned'}</small></button>; }) : <div className="manager-option-empty">No matching managers. Try another name or email.</div>}</div>}</div><small>Choose an existing manager account; type to filter by name or email.</small></label>
          <label className="form-field"><span>Facility <b>*</b></span><select required value={facilityId} disabled={loading || facilities.length === 0} onChange={(event) => setFacilityId(event.target.value)}><option value="">{loading ? 'Loading facilities…' : 'Select a facility'}</option>{facilities.map((facility) => <option key={facility.id} value={facility.id}>{facility.name}</option>)}</select></label>
          <small className="form-field-hint">The account must already have the Manager role.</small>
          <button className="button button-primary" type="submit" disabled={saving || loading || managersLoading || facilities.length === 0 || !managerId}>{saving ? 'Assigning…' : 'Assign manager'}<ArrowRight size={16} /></button>
        </form>
      </section>
    </div>
    <section className="panel inventory-table-panel"><div className="inventory-toolbar"><div><h2>Facilities</h2><p>{loading ? 'Loading facility records…' : `${facilities.length} ${facilities.length === 1 ? 'facility' : 'facilities'} in the network`}</p></div></div>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>Facility</th><th>Address</th><th>Contact phone</th><th><span className="sr-only">Facility ID</span></th></tr></thead><tbody>{facilities.map((facility) => <tr key={facility.id}><td><strong>{facility.name}</strong></td><td>{facility.address || '—'}</td><td>{facility.contact_phone || '—'}</td><td><code>{facility.id}</code></td></tr>)}{!loading && facilities.length === 0 && <tr><td colSpan={4}><div className="empty-state"><span className="empty-icon"><Building2 size={21} /></span><strong>No facilities yet</strong><p>Create the first facility above.</p></div></td></tr>}</tbody></table></div>
    </section>
  </div>;
}
