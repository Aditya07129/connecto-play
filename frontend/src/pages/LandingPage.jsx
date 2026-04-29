import { Link } from 'react-router-dom';
import { Zap, Map, Swords, MapPin, MessageCircle, Brain, Trophy, ArrowRight, Star, Shield, Gauge } from 'lucide-react';

export default function LandingPage() {
  const features = [
    { icon: Map, title: 'Nearby Discovery', desc: 'Find players, venues, and matches around you using Google Maps', gradient: 'from-blue-500 to-cyan-500' },
    { icon: Swords, title: 'Match System', desc: 'Create and join matches across 12+ sports with live scorecards', gradient: 'from-violet-500 to-purple-500' },
    { icon: MapPin, title: 'Venue Booking', desc: 'Book sports venues with real-time slot availability and Razorpay payments', gradient: 'from-emerald-500 to-teal-500' },
    { icon: MessageCircle, title: 'Real-Time Chat', desc: 'Community, match, and direct chats powered by Socket.IO', gradient: 'from-rose-500 to-pink-500' },
    { icon: Brain, title: 'AI Insights', desc: 'Smart player matching, venue recommendations, and performance analytics', gradient: 'from-amber-500 to-orange-500' },
    { icon: Trophy, title: 'Sponsorships', desc: 'Connect with sponsors, showcase performance, grow your career', gradient: 'from-indigo-500 to-blue-500' },
  ];

  const sports = ['🏏', '⚽', '🏀', '🏸', '🎾', '🏓', '🏊', '🥊', '🥋', '🤼', '⛸️', '🎯'];

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute w-[800px] h-[800px] -top-40 left-1/2 -translate-x-1/2 rounded-full bg-primary-500/8 blur-3xl" />
          <div className="absolute w-[400px] h-[400px] bottom-0 right-0 rounded-full bg-accent-500/5 blur-3xl" />
        </div>

        <nav className="relative z-10 flex items-center justify-between px-6 lg:px-12 py-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white">PlayConnect</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="btn-secondary">Sign In</Link>
            <Link to="/register" className="btn-primary">Get Started</Link>
          </div>
        </nav>

        <div className="relative z-10 max-w-4xl mx-auto text-center px-6 py-24 lg:py-36">
          {/* Sport emojis */}
          <div className="flex justify-center gap-2 mb-8">
            {sports.map((s, i) => (
              <span key={i} className="text-2xl opacity-40 hover:opacity-100 hover:scale-125 transition-all cursor-default">{s}</span>
            ))}
          </div>

          <h1 className="text-4xl lg:text-6xl font-black text-white leading-tight mb-6">
            Your Sports.
            <br />
            <span className="bg-gradient-to-r from-primary-400 via-accent-400 to-primary-400 bg-clip-text text-transparent">
              Connected.
            </span>
          </h1>
          <p className="text-lg text-white/50 max-w-2xl mx-auto mb-10">
            Find players, join matches, book venues, and connect with sponsors.
            The all-in-one platform for athletes who mean business.
          </p>
          <div className="flex justify-center gap-4">
            <Link to="/register" className="btn-primary text-base py-3 px-8">
              Start Playing <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/login" className="btn-secondary text-base py-3 px-8">
              Demo Login
            </Link>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-white mb-3">Everything You Need</h2>
          <p className="text-white/40">Built for serious athletes and sports communities</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map(({ icon: Icon, title, desc, gradient }) => (
            <div key={title} className="glass-card glass-card-hover p-6 group">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-base font-semibold text-white mb-2">{title}</h3>
              <p className="text-sm text-white/40 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Trust badges */}
      <div className="max-w-4xl mx-auto px-6 py-16">
        <div className="grid grid-cols-3 gap-6">
          {[
            { icon: Shield, label: 'Secure Payments', desc: 'Razorpay verified' },
            { icon: Gauge, label: 'Real-Time', desc: 'Live scores & chat' },
            { icon: Star, label: '12+ Sports', desc: 'Cricket to Boxing' },
          ].map(({ icon: Icon, label, desc }) => (
            <div key={label} className="text-center">
              <Icon className="w-8 h-8 text-primary-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-white">{label}</p>
              <p className="text-xs text-white/30">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <div className="glass-card p-10 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary-500/10 to-accent-500/10" />
          <div className="relative">
            <h2 className="text-2xl font-bold text-white mb-3">Ready to Play?</h2>
            <p className="text-white/40 mb-6">Join thousands of players connecting through sports</p>
            <Link to="/register" className="btn-primary text-base py-3 px-10">
              Create Free Account <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-white/5 px-6 py-8">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-primary-400" />
            <span className="text-sm font-bold text-white/60">PlayConnect</span>
          </div>
          <p className="text-xs text-white/20">© 2026 PlayConnect. Built for athletes.</p>
        </div>
      </footer>
    </div>
  );
}
