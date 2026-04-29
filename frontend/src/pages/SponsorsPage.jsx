import { useEffect, useState } from 'react';
import { sponsorAPI, chatAPI } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Trophy, Users, MessageCircle, Star, Send } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SponsorsPage() {
  const { user } = useAuth();
  const [sponsors, setSponsors] = useState([]);
  const [players, setPlayers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [tab, setTab] = useState(user?.role === 'SPONSOR' ? 'players' : 'sponsors');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [tab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'sponsors') {
        const res = await sponsorAPI.list();
        setSponsors(res.data || []);
      } else if (tab === 'players') {
        const res = await sponsorAPI.browsePlayers({});
        setPlayers(res.data || []);
      } else if (tab === 'requests') {
        const res = user?.role === 'SPONSOR' ? await sponsorAPI.getRequests() : await sponsorAPI.getMyRequests();
        setRequests(res.data || []);
      }
    } catch (_) {}
    setLoading(false);
  };

  const handleRequest = async (sponsorId) => {
    try {
      await sponsorAPI.requestSponsorship({ sponsorId, message: 'I would love to be sponsored!' });
      toast.success('Sponsorship request sent!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Request failed');
    }
  };

  const handleChat = async (userId) => {
    try {
      await chatAPI.createDirect(userId);
      toast.success('Chat created! Go to Chat page.');
    } catch (err) {
      toast.error('Failed to create chat');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-400" /> Sponsors
        </h1>
        <div className="flex gap-2">
          <button onClick={() => setTab('sponsors')} className={`btn-secondary text-xs ${tab === 'sponsors' ? '!bg-primary-500/20' : ''}`}>Sponsors</button>
          {user?.role === 'SPONSOR' && (
            <button onClick={() => setTab('players')} className={`btn-secondary text-xs ${tab === 'players' ? '!bg-primary-500/20' : ''}`}>Browse Players</button>
          )}
          <button onClick={() => setTab('requests')} className={`btn-secondary text-xs ${tab === 'requests' ? '!bg-primary-500/20' : ''}`}>Requests</button>
        </div>
      </div>

      {loading ? (
        <div className="glass-card p-12 text-center text-white/30">Loading...</div>
      ) : tab === 'sponsors' ? (
        <div className="grid md:grid-cols-2 gap-4">
          {sponsors.map((s) => (
            <div key={s.id} className="glass-card p-5">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/10 flex items-center justify-center">
                  <Trophy className="w-6 h-6 text-amber-400" />
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-white">{s.companyName}</h3>
                  <p className="text-xs text-white/40 mt-1">{s.description || 'Sports Sponsor'}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {s.interests?.map(i => <span key={i} className="badge badge-warning text-[10px]">{i}</span>)}
                  </div>
                  <div className="flex gap-2 mt-3">
                    {user?.role === 'PLAYER' && (
                      <button onClick={() => handleRequest(s.id)} className="btn-accent text-xs py-1 px-3">
                        <Send className="w-3 h-3" /> Request
                      </button>
                    )}
                    <button onClick={() => handleChat(s.userId)} className="btn-secondary text-xs py-1 px-3">
                      <MessageCircle className="w-3 h-3" /> Chat
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'players' ? (
        <div className="grid md:grid-cols-2 gap-4">
          {players.map((p) => (
            <div key={p.id} className="glass-card p-5">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white font-bold">
                  {p.profile?.displayName?.[0] || 'P'}
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-white">{p.profile?.displayName}</h3>
                  <p className="text-xs text-white/40">{p.profile?.bio}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {p.sports?.map(s => (
                      <span key={s.name} className="badge badge-primary text-[10px]">{s.icon} {s.name} ({s.skillLevel})</span>
                    ))}
                  </div>
                  <p className="text-xs text-white/30 mt-2">
                    <Star className="w-3 h-3 inline" /> {p.stats?.totalMatches || 0} matches played
                  </p>
                  <button onClick={() => handleChat(p.id)} className="btn-secondary text-xs py-1 px-3 mt-2">
                    <MessageCircle className="w-3 h-3" /> Chat
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {requests.length === 0 ? (
            <div className="glass-card p-12 text-center text-white/30">No requests yet</div>
          ) : requests.map((r) => (
            <div key={r.id} className="glass-card p-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-white">{r.player?.profile?.displayName || r.sponsor?.companyName}</p>
                <p className="text-xs text-white/40">{r.message}</p>
              </div>
              <span className={`badge ${r.status === 'ACCEPTED' ? 'badge-success' : r.status === 'REJECTED' ? 'badge-danger' : 'badge-warning'}`}>
                {r.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
