import { useEffect, useState } from 'react';
import { matchAPI, profileAPI } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Swords, Plus, Users, Clock, MapPin, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function MatchesPage() {
  const { user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [sports, setSports] = useState([]);
  const [filter, setFilter] = useState({ sportId: '', status: 'OPEN' });
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: '', sportId: '', description: '', latitude: 19.076, longitude: 72.8777,
    scheduledAt: '', maxPlayers: 10, venueId: '',
  });

  useEffect(() => {
    profileAPI.getAllSports().then(r => setSports(r.data)).catch(() => {});
    loadMatches();
  }, [filter]);

  const loadMatches = async () => {
    setLoading(true);
    try {
      const res = await matchAPI.list({ ...filter, page: 1, limit: 50 });
      setMatches(res.data.matches || []);
    } catch (_) {}
    setLoading(false);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await matchAPI.create({ ...form, scheduledAt: new Date(form.scheduledAt).toISOString() });
      toast.success('Match created!');
      setShowCreate(false);
      loadMatches();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create match');
    }
  };

  const handleJoin = async (matchId) => {
    try {
      await matchAPI.join(matchId, { team: 'NONE' });
      toast.success('Joined match!');
      loadMatches();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to join');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Swords className="w-5 h-5 text-primary-400" /> Matches
          </h1>
          <p className="text-xs text-white/40 mt-1">{matches.length} matches found</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Create Match
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <select value={filter.sportId} onChange={e => setFilter({...filter, sportId: e.target.value})} className="input-field w-auto">
          <option value="">All Sports</option>
          {sports.map(s => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}
        </select>
        <select value={filter.status} onChange={e => setFilter({...filter, status: e.target.value})} className="input-field w-auto">
          {['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Match list */}
      <div className="grid gap-4">
        {loading ? (
          <div className="glass-card p-20 text-center text-white/30">Loading matches...</div>
        ) : matches.length === 0 ? (
          <div className="glass-card p-20 text-center text-white/30">No matches found. Create one!</div>
        ) : matches.map((m) => (
          <div key={m.id} className="glass-card glass-card-hover p-5">
            <div className="flex items-start justify-between">
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-primary-600/10 flex items-center justify-center text-2xl">
                  {m.sport?.icon || '⚽'}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">{m.title}</h3>
                  <p className="text-xs text-white/40 mt-1">{m.sport?.name} · Created by {m.creator?.profile?.displayName}</p>
                  <div className="flex gap-4 mt-2 text-xs text-white/50">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(m.scheduledAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                    <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {m._count?.participants || 0}/{m.maxPlayers}</span>
                    {m.venue && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {m.venue.name}</span>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`badge ${m.status === 'OPEN' ? 'badge-success' : m.status === 'IN_PROGRESS' ? 'badge-warning' : 'badge-primary'}`}>
                  {m.status}
                </span>
                {m.status === 'OPEN' && m.creator?.id !== user?.id && (
                  <button onClick={() => handleJoin(m.id)} className="btn-accent text-xs py-1.5 px-3">Join</button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="glass-card p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">Create Match</h2>
              <button onClick={() => setShowCreate(false)} className="text-white/40 hover:text-white"><X className="w-5 h-5"/></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Match title" className="input-field" required />
              <select value={form.sportId} onChange={e => setForm({...form, sportId: e.target.value})} className="input-field" required>
                <option value="">Select Sport</option>
                {sports.map(s => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}
              </select>
              <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Description (optional)" className="input-field" rows={2} />
              <input type="datetime-local" value={form.scheduledAt} onChange={e => setForm({...form, scheduledAt: e.target.value})} className="input-field" required />
              <input type="number" value={form.maxPlayers} onChange={e => setForm({...form, maxPlayers: parseInt(e.target.value)})} min={2} max={100} className="input-field" placeholder="Max players" />
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="any" value={form.latitude} onChange={e => setForm({...form, latitude: parseFloat(e.target.value)})} className="input-field" placeholder="Latitude" />
                <input type="number" step="any" value={form.longitude} onChange={e => setForm({...form, longitude: parseFloat(e.target.value)})} className="input-field" placeholder="Longitude" />
              </div>
              <button type="submit" className="btn-primary w-full">Create Match</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
