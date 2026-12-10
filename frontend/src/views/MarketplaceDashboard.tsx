import { ArrowRight, Boxes, Check, Filter, MapPin, Package, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

interface Listing { id: string; material_name: string; quantity: number; unit: string; asking_price: number; seller_facility: string; status: string; }
const lotStyle = ['plastic', 'metal', 'fiber', 'pet'];
const tabs = ['All materials', 'Plastics', 'Metals', 'Fiber'];

export default function MarketplaceDashboard() {
  const { session } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadIssue, setLoadIssue] = useState(false);
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('All materials');
  const [selected, setSelected] = useState<Listing | null>(null);
  const [bid, setBid] = useState('');
  const [bidState, setBidState] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [bidError, setBidError] = useState('');
  const [sortOpen, setSortOpen] = useState(false);
  const [sortBy, setSortBy] = useState('Recommended');
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    api.get('/marketplace/listings').then(({ data }) => { if (!Array.isArray(data)) throw new Error('Invalid listings response'); if (active) setListings(data); }).catch(() => { if (active) { setListings([]); setLoadIssue(true); } }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!selected) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelected(null); };
    window.addEventListener('keydown', closeOnEscape);
    closeButtonRef.current?.focus();
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selected]);

  const filteredLots = useMemo(() => listings.filter((lot) => {
    const matchesSearch = lot.material_name.toLowerCase().includes(query.toLowerCase()) || lot.seller_facility.toLowerCase().includes(query.toLowerCase());
    const material = lot.material_name.toLowerCase();
    const group = material.includes('plastic') || material.includes('pet') || material.includes('hdpe') ? 'Plastics' : material.includes('aluminum') || material.includes('metal') ? 'Metals' : 'Fiber';
    return matchesSearch && (activeTab === 'All materials' || group === activeTab);
  }).sort((a, b) => sortBy === 'Price: low to high' ? a.asking_price - b.asking_price : sortBy === 'Largest lots' ? b.quantity - a.quantity : 0), [listings, query, activeTab, sortBy]);

  const submitBid = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    if (!session?.access_token) { setBidState('error'); setBidError('Your session has expired. Please sign in again.'); return; }
    setBidState('saving');
    setBidError('');
    try { await api.post(`/marketplace/listings/${selected.id}/bids`, { bid_amount: Number(bid) }, { headers: { Authorization: `Bearer ${session.access_token}` } }); setBidState('success'); }
    catch (cause: any) { setBidState('error'); setBidError(cause.response?.status === 401 ? 'Your session has expired. Please sign in again.' : 'We couldn’t submit your bid. Please try again.'); }
  };

  const categoryFor = (name: string) => name.toLowerCase().includes('aluminum') ? 'METALS' : name.toLowerCase().includes('cardboard') || name.toLowerCase().includes('occ') ? 'FIBER' : 'PLASTICS';

  return <div className="marketplace-page">
    <section className="page-heading-row"><div><div className="eyebrow"><span className="live-pulse" />RAMP BUYER NETWORK</div><h1>Materials marketplace</h1><p>Browse active material listings from recovery facilities.</p></div></section>
    <section className="market-toolbar"><div className="market-tabs" role="group" aria-label="Filter marketplace by material type">{tabs.map((tab) => <button type="button" aria-pressed={activeTab === tab} className={activeTab === tab ? 'active' : ''} key={tab} onClick={() => setActiveTab(tab)}>{tab}</button>)}</div><label className="table-search market-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search materials or facilities" aria-label="Search listings" /></label><div className="market-sort-control"><button className="filter-button" type="button" aria-expanded={sortOpen} onClick={() => setSortOpen(!sortOpen)}><Filter size={15} /><span>Sort</span></button>{sortOpen && <div className="market-sort-menu" role="group" aria-label="Sort listings">{['Recommended', 'Price: low to high', 'Largest lots'].map((option) => <button type="button" key={option} className={sortBy === option ? 'selected' : ''} aria-pressed={sortBy === option} onClick={() => { setSortBy(option); setSortOpen(false); }}>{option}</button>)}</div>}</div></section>
    {loading ? <div className="panel market-loading"><span className="startup-loader" /> Loading available listings…</div> : loadIssue ? <div className="empty-state market-empty" role="alert"><strong>Listings could not be loaded</strong><p>Check your connection and try again later.</p></div> : <div className="market-content-grid"><section className="lot-grid" aria-label="Material listings">{filteredLots.map((lot, index) => <article className="lot-card" key={lot.id}>
      <div className={`lot-visual lot-visual-${lotStyle[index % lotStyle.length]}`}><div className="lot-visual-top"><span className="lot-category">{categoryFor(lot.material_name)}</span></div><div className="material-art" aria-hidden="true"><span className="art-ring ring-one" /><span className="art-ring ring-two" /><Package size={49} strokeWidth={1.15} /></div></div>
      <div className="lot-card-body"><div className="lot-title-row"><h2>{lot.material_name}</h2></div><p className="lot-location"><MapPin size={13} /> {lot.seller_facility}</p><div className="lot-specs"><div><span>WEIGHT</span><strong>{lot.quantity} {lot.unit}</strong></div></div><div className="lot-buy-row"><div><span>Asking price</span><strong>₱{Number(lot.asking_price).toLocaleString()}<small>/{lot.unit}</small></strong></div><button className="button button-primary bid-button" onClick={() => { setSelected(lot); setBid(String(lot.asking_price)); setBidState('idle'); }} type="button">Place bid<ArrowRight size={14} /></button></div></div>
    </article>)}{filteredLots.length === 0 && <div className="empty-state market-empty"><span className="empty-icon"><Boxes size={21} /></span><strong>{listings.length ? 'No lots match your search' : 'No active listings yet'}</strong><p>{listings.length ? 'Try a different material or facility name.' : 'Active material listings will appear here when available.'}</p></div>}</section></div>}
    {selected && <div className="modal-backdrop" role="presentation" onClick={() => setSelected(null)}><section className="bid-modal" role="dialog" aria-modal="true" aria-labelledby="bid-modal-title" onClick={(event) => event.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">SUBMIT AN OFFER</span><h2 id="bid-modal-title">{selected.material_name}</h2><p>{selected.seller_facility} · {selected.quantity} {selected.unit}</p></div><button ref={closeButtonRef} className="icon-button" type="button" onClick={() => setSelected(null)} aria-label="Close dialog"><X size={18} /></button></div>{bidState === 'success' ? <><div className="bid-success"><span><Check size={21} /></span><strong>Offer submitted</strong><p>Your bid has been sent to the seller for review.</p></div><button className="button button-primary modal-submit" type="button" onClick={() => setSelected(null)}>Done</button></> : <form onSubmit={submitBid}><label className="form-field"><span>Your offer (₱ per {selected.unit})</span><input required type="number" min="0.01" step="0.01" value={bid} onChange={(event) => setBid(event.target.value)} /><small>Asking price: ₱{Number(selected.asking_price).toLocaleString()} / {selected.unit}</small></label>{bidState === 'error' && <div className="inline-alert" role="alert"><X size={15} />{bidError}</div>}<button className="button button-primary modal-submit" type="submit" disabled={bidState === 'saving'}>{bidState === 'saving' ? 'Submitting…' : 'Submit offer'}<ArrowRight size={15} /></button></form>}</section></div>}
  </div>;
}
