import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { profileAPI } from '../lib/api';
import { User, Save, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [sports, setSports] = useState([]);
  const [allSports, setAllSports] = useState([]);
  const [profile, setProfile] = useState({
    displayName: '', bio: '', city: '', latitude: '', longitude: '', phone: '',
  });
  const [userSports, setUserSports] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    profileAPI.getAllSports().then(r => setAllSports(r.data || [])).catch(() => {});
    if (user?.profile) {
      setProfile({
        displayName: user.profile.displayName || '',
        bio: user.profile.bio || '',
        city: user.profile.city || '',
        latitude: user.profile.latitude || '',
        longitude: user.profile.longitude || '',
        phone: user.profile.phone || '',
      });
    }
    if (user?.sports) {
      setUserSports(user.sports.map(s => ({ sportId: s.id, skillLevel: s.skillLevel })));
    }
  }, [user]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await profileAPI.update({
        ...profile,
        latitude: profile.latitude ? parseFloat(profile.latitude) : null,
        longitude: profile.longitude ? parseFloat(profile.longitude) : null,
      });
      await profileAPI.setSports(userSports);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Update failed');
    }
    setSaving(false);
  };

  const detectLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setProfile({
            ...profile,
            latitude: pos.coords.latitude.toFixed(6),
            longitude: pos.coords.longitude.toFixed(6),
          });
          toast.success('Location detected!');
        },
        () => toast.error('Location access denied')
      );
    }
  };

  const toggleSport = (sportId) => {
    const exists = userSports.find(s => s.sportId === sportId);
    if (exists) {
      setUserSports(userSports.filter(s => s.sportId !== sportId));
    } else {
      setUserSports([...userSports, { sportId, skillLevel: 'BEGINNER' }]);
    }
  };

  const updateSkill = (sportId, skillLevel) => {
    setUserSports(userSports.map(s => s.sportId === sportId ? { ...s, skillLevel } : s));
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-xl font-bold text-white flex items-center gap-2">
        <User className="w-5 h-5 text-primary-400" /> Profile Settings
      </h1>

      {/* Profile form */}
      <div className="glass-card p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-white/60 mb-2">Display Name</label>
          <input value={profile.displayName} onChange={e => setProfile({...profile, displayName: e.target.value})} className="input-field" />
        </div>
        <div>
          <label className="block text-sm font-medium text-white/60 mb-2">Bio</label>
          <textarea value={profile.bio} onChange={e => setProfile({...profile, bio: e.target.value})} className="input-field" rows={3} />
        </div>
        <div>
          <label className="block text-sm font-medium text-white/60 mb-2">City</label>
          <input value={profile.city} onChange={e => setProfile({...profile, city: e.target.value})} className="input-field" />
        </div>
        <div>
          <label className="block text-sm font-medium text-white/60 mb-2 flex items-center gap-2">
            Location
            <button onClick={detectLocation} className="btn-secondary text-[10px] py-1 px-2">
              <MapPin className="w-3 h-3" /> Detect
            </button>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input value={profile.latitude} onChange={e => setProfile({...profile, latitude: e.target.value})} className="input-field" placeholder="Latitude" />
            <input value={profile.longitude} onChange={e => setProfile({...profile, longitude: e.target.value})} className="input-field" placeholder="Longitude" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-white/60 mb-2">Phone</label>
          <input value={profile.phone} onChange={e => setProfile({...profile, phone: e.target.value})} className="input-field" />
        </div>
      </div>

      {/* Sports */}
      <div className="glass-card p-6">
        <h2 className="text-sm font-bold text-white mb-4">Your Sports</h2>
        <div className="grid grid-cols-2 gap-3">
          {allSports.map((s) => {
            const selected = userSports.find(us => us.sportId === s.id);
            return (
              <div key={s.id} className={`p-3 rounded-xl border transition-all cursor-pointer ${selected ? 'border-primary-500/40 bg-primary-500/10' : 'border-white/8 bg-white/3 hover:bg-white/5'}`}>
                <div className="flex items-center gap-2" onClick={() => toggleSport(s.id)}>
                  <span className="text-xl">{s.icon}</span>
                  <span className="text-sm font-medium text-white">{s.name}</span>
                </div>
                {selected && (
                  <select
                    value={selected.skillLevel}
                    onChange={e => updateSkill(s.id, e.target.value)}
                    className="mt-2 input-field py-1 text-xs"
                    onClick={e => e.stopPropagation()}
                  >
                    {['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'PRO'].map(l => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <button onClick={handleSave} disabled={saving} className="btn-primary w-full py-3">
        <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile'}
      </button>

      {/* Account info */}
      <div className="glass-card p-4">
        <div className="flex justify-between items-center text-xs text-white/40">
          <span>Email: {user?.email}</span>
          <span className="badge badge-primary">{user?.role}</span>
        </div>
      </div>
    </div>
  );
}
