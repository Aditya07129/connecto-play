import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { matchAPI, venueAPI, bookingAPI, aiAPI } from '../lib/api';
import { Link } from 'react-router-dom';
import { Swords, MapPin, Calendar, Brain, TrendingUp, Users, Zap, ArrowRight } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ matches: 0, venues: 0, bookings: 0 });
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [matchRes, venueRes, bookingRes] = await Promise.allSettled([
          matchAPI.list({ page: 1, limit: 1 }),
          venueAPI.list({ page: 1, limit: 1 }),
          bookingAPI.getMy(),
        ]);

        setStats({
          matches: matchRes.status === 'fulfilled' ? matchRes.value.data.total || 0 : 0,
          venues: venueRes.status === 'fulfilled' ? venueRes.value.data.total || 0 : 0,
          bookings: bookingRes.status === 'fulfilled' ? bookingRes.value.data.length || 0 : 0,
        });

        try {
          const aiRes = await aiAPI.matchSuggestions();
          setSuggestions(aiRes.data?.slice(0, 3) || []);
        } catch (_) {}
      } catch (_) {}
      setLoading(false);
    };
    load();
  }, []);

  const quickActions = [
    { to: '/map', icon: MapPin, label: 'Discover Nearby', desc: 'Find players, venues & matches', gradient: 'from-blue-500 to-cyan-500' },
    { to: '/matches', icon: Swords, label: 'Join a Match', desc: 'Browse open matches', gradient: 'from-violet-500 to-purple-500' },
    { to: '/venues', icon: Calendar, label: 'Book Venue', desc: 'Reserve a sports venue', gradient: 'from-emerald-500 to-teal-500' },
    { to: '/ai', icon: Brain, label: 'AI Insights', desc: 'Smart recommendations', gradient: 'from-amber-500 to-orange-500' },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Welcome banner */}
      <div className="glass-card p-6 lg:p-8 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-60 h-60 bg-primary-500/10 rounded-full blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-5 h-5 text-primary-400" />
            <span className="text-xs font-semibold text-primary-400 uppercase tracking-wider">Dashboard</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white mb-2">
            Welcome back, {user?.profile?.displayName || 'Player'} 👋
          </h1>
          <p className="text-white/40 text-sm">
            {user?.role === 'VENUE_OWNER' ? 'Manage your venues and bookings' :
             user?.role === 'SPONSOR' ? 'Discover talented players to sponsor' :
             'Find matches, book venues, and level up your game'}
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Matches', value: stats.matches, icon: Swords, color: 'text-blue-400' },
          { label: 'Venues', value: stats.venues, icon: MapPin, color: 'text-emerald-400' },
          { label: 'My Bookings', value: stats.bookings, icon: Calendar, color: 'text-violet-400' },
          { label: 'Sports', value: user?.sports?.length || 0, icon: TrendingUp, color: 'text-amber-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="stat-card">
            <Icon className={`w-5 h-5 ${color} mb-3`} />
            <p className="text-2xl font-bold text-white">{loading ? '—' : value}</p>
            <p className="text-xs text-white/40 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map(({ to, icon: Icon, label, desc, gradient }) => (
            <Link key={to} to={to} className="glass-card glass-card-hover p-5 group">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-sm font-semibold text-white mb-1">{label}</h3>
              <p className="text-xs text-white/30">{desc}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* AI Suggestions */}
      {suggestions.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary-400" />
              Recommended for You
            </h2>
            <Link to="/ai" className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1">
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="grid gap-3">
            {suggestions.map((s) => (
              <Link key={s.id} to={`/matches`} className="glass-card glass-card-hover p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{s.sport?.icon || '⚽'}</span>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{s.title}</h3>
                    <p className="text-xs text-white/40">
                      {s.distance ? `${s.distance} km away` : ''} · {s.slotsAvailable || 0} spots left
                    </p>
                  </div>
                </div>
                <div className="badge badge-primary">{s.recommendationScore || 0}% match</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* User sports */}
      {user?.sports?.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-white mb-4">Your Sports</h2>
          <div className="flex flex-wrap gap-2">
            {user.sports.map((s) => (
              <div key={s.id} className="glass-card px-4 py-2.5 flex items-center gap-2">
                <span className="text-lg">{s.icon}</span>
                <span className="text-sm font-medium text-white">{s.name}</span>
                <span className="badge badge-primary">{s.skillLevel}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
