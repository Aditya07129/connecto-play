import { useEffect, useState } from 'react';
import { aiAPI } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Brain, Users, Swords, MapPin, Trophy, BarChart3, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';

export default function AIPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('players');
  const [data, setData] = useState([]);
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTabData();
  }, [tab]);

  const loadTabData = async () => {
    setLoading(true);
    try {
      if (tab === 'players') {
        const res = await aiAPI.playerMatch({ radiusKm: 100 });
        setData(res.data || []);
      } else if (tab === 'matches') {
        const res = await aiAPI.matchSuggestions();
        setData(res.data || []);
      } else if (tab === 'venues') {
        const res = await aiAPI.venueSuggestions({ radiusKm: 100 });
        setData(res.data || []);
      } else if (tab === 'performance') {
        const res = await aiAPI.performance();
        setPerformance(res.data);
      } else if (tab === 'sponsor') {
        const res = await aiAPI.sponsorMatch();
        setData(res.data || []);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const tabs = [
    { key: 'players', label: 'Player Match', icon: Users },
    { key: 'matches', label: 'Match Suggestions', icon: Swords },
    { key: 'venues', label: 'Venue Recs', icon: MapPin },
    { key: 'performance', label: 'Analytics', icon: BarChart3 },
    ...(user?.role === 'SPONSOR' ? [{ key: 'sponsor', label: 'Sponsor Match', icon: Trophy }] : []),
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Brain className="w-5 h-5 text-primary-400" /> AI Insights
        </h1>
        <p className="text-xs text-white/40 mt-1">Smart recommendations powered by data analysis</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`btn-secondary text-xs ${tab === key ? '!bg-primary-500/20 !border-primary-500/30 !text-primary-300' : ''}`}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="glass-card p-12 text-center text-white/30">Analyzing data...</div>
      ) : tab === 'performance' && performance ? (
        <div className="space-y-6">
          {/* Stats cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Matches', value: performance.totalMatches, icon: Swords },
              { label: 'Participation', value: `${performance.participationRate}%`, icon: TrendingUp },
              { label: 'Monthly Avg', value: performance.avgMatchesPerMonth, icon: BarChart3 },
              { label: 'Consistency', value: `${performance.consistencyScore}%`, icon: Brain },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="stat-card">
                <Icon className="w-5 h-5 text-primary-400 mb-2" />
                <p className="text-2xl font-bold text-white">{value}</p>
                <p className="text-xs text-white/40">{label}</p>
              </div>
            ))}
          </div>

          {/* Sport breakdown chart */}
          {performance.sportBreakdown?.length > 0 && (
            <div className="glass-card p-6">
              <h3 className="text-sm font-bold text-white mb-4">Sport Breakdown</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={performance.sportBreakdown}>
                  <XAxis dataKey="sport" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} />
                  <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff' }} />
                  <Bar dataKey="total" fill="#6366f1" radius={[6, 6, 0, 0]} name="Total" />
                  <Bar dataKey="completed" fill="#10b981" radius={[6, 6, 0, 0]} name="Completed" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Skills radar */}
          {performance.skills?.length > 0 && (
            <div className="glass-card p-6">
              <h3 className="text-sm font-bold text-white mb-4">Skill Levels</h3>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={performance.skills.map(s => ({ ...s, sport: `${s.icon} ${s.sport}` }))}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="sport" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 4]} tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} />
                  <Radar dataKey="numericLevel" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-4">
          {data.length === 0 ? (
            <div className="glass-card p-12 text-center text-white/30">
              No recommendations available. Try updating your profile and sports preferences.
            </div>
          ) : data.map((item, i) => (
            <div key={item.id || i} className="glass-card glass-card-hover p-5">
              <div className="flex items-start justify-between">
                <div className="flex gap-3">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500/20 to-primary-600/10 flex items-center justify-center text-xl">
                    {tab === 'players' ? (item.sports?.[0]?.icon || '👤') :
                     tab === 'matches' ? (item.sport?.icon || '⚽') :
                     tab === 'venues' ? (item.sport?.icon || '🏟️') :
                     '👤'}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {item.displayName || item.title || item.name || item.profile?.displayName}
                    </h3>
                    <p className="text-xs text-white/40 mt-0.5">
                      {item.city && `📍 ${item.city}`}
                      {item.distance != null && ` · ${item.distance} km away`}
                      {item.pricePerHour && ` · ₹${item.pricePerHour}/hr`}
                      {item.address && ` · ${item.address}`}
                    </p>
                    {item.sports && (
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {item.sports.map(s => (
                          <span key={s.name} className="badge badge-primary text-[10px]">
                            {s.icon || ''} {s.name} {s.skillLevel ? `(${s.skillLevel})` : ''}
                          </span>
                        ))}
                      </div>
                    )}
                    {item.scoreBreakdown && (
                      <div className="flex gap-3 mt-2 text-[10px] text-white/30">
                        {Object.entries(item.scoreBreakdown).map(([k, v]) => (
                          <span key={k}>{k}: {v}%</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-primary-400">
                    {item.matchScore || item.recommendationScore || 0}%
                  </div>
                  <p className="text-[10px] text-white/30">match score</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
