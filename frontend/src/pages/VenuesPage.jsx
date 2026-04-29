import { useEffect, useState } from 'react';
import { venueAPI, bookingAPI, profileAPI } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { MapPin, Star, Clock, CreditCard, Calendar, Check, X, Loader2, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';

export default function VenuesPage() {
  const { user } = useAuth();
  const [venues, setVenues] = useState([]);
  const [sports, setSports] = useState([]);
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState({ sportId: '' });
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [tab, setTab] = useState('browse'); // browse | my-bookings

  useEffect(() => {
    profileAPI.getAllSports().then(r => setSports(r.data)).catch(() => {});
    loadVenues();
  }, [filter]);

  const loadVenues = async () => {
    setLoading(true);
    try {
      const res = await venueAPI.list({ ...filter, page: 1, limit: 50 });
      setVenues(res.data.venues || []);
    } catch (_) {}
    setLoading(false);
  };

  const loadSlots = async (venue) => {
    setSelectedVenue(venue);
    try {
      const res = await venueAPI.getSlots(venue.id);
      setSlots(res.data || []);
    } catch (_) {
      setSlots([]);
    }
  };

  const loadBookings = async () => {
    try {
      const res = await bookingAPI.getMy();
      setBookings(res.data || []);
    } catch (_) {}
  };

  const handleBook = async (slot) => {
    if (booking) return;
    setBooking(true);
    setSelectedSlot(slot);

    try {
      const idempotencyKey = uuidv4();
      const res = await bookingAPI.create({ venueSlotId: slot.id, idempotencyKey });
      const { razorpayOrderId, amount } = res.data;

      // Open Razorpay checkout
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount,
        currency: 'INR',
        name: 'PlayConnect',
        description: `Booking: ${selectedVenue.name}`,
        order_id: razorpayOrderId,
        handler: async function (response) {
          try {
            await bookingAPI.verify({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            toast.success('Booking confirmed! 🎉');
            loadSlots(selectedVenue);
          } catch (err) {
            toast.error('Payment verification failed');
          }
        },
        modal: {
          ondismiss: function () {
            toast.error('Payment cancelled');
          },
        },
        prefill: { email: user?.email },
        theme: { color: '#6366f1' },
      };

      if (window.Razorpay) {
        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        toast.success(`Booking created! (Razorpay SDK not loaded - order: ${razorpayOrderId})`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Booking failed');
    }
    setBooking(false);
    setSelectedSlot(null);
  };

  const handleCancel = async (bookingId) => {
    try {
      await bookingAPI.cancel(bookingId);
      toast.success('Booking cancelled');
      loadBookings();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Cancel failed');
    }
  };

  // Group slots by date
  const slotsByDate = slots.reduce((acc, s) => {
    const d = new Date(s.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    if (!acc[d]) acc[d] = [];
    acc[d].push(s);
    return acc;
  }, {});

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <MapPin className="w-5 h-5 text-emerald-400" /> Venues
        </h1>
        <div className="flex gap-2">
          <button onClick={() => { setTab('browse'); }} className={`btn-secondary text-xs ${tab === 'browse' ? '!bg-primary-500/20 !border-primary-500/30' : ''}`}>Browse</button>
          <button onClick={() => { setTab('my-bookings'); loadBookings(); }} className={`btn-secondary text-xs ${tab === 'my-bookings' ? '!bg-primary-500/20 !border-primary-500/30' : ''}`}>My Bookings</button>
        </div>
      </div>

      {tab === 'browse' && (
        <>
          {/* Filters */}
          <div className="flex gap-3">
            <select value={filter.sportId} onChange={e => setFilter({...filter, sportId: e.target.value})} className="input-field w-auto">
              <option value="">All Sports</option>
              {sports.map(s => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}
            </select>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            {/* Venue list */}
            <div className="space-y-3">
              {loading ? (
                <div className="glass-card p-12 text-center text-white/30">Loading venues...</div>
              ) : venues.length === 0 ? (
                <div className="glass-card p-12 text-center text-white/30">No venues found</div>
              ) : venues.map((v) => (
                <div
                  key={v.id}
                  onClick={() => loadSlots(v)}
                  className={`glass-card glass-card-hover p-4 cursor-pointer ${selectedVenue?.id === v.id ? '!border-emerald-500/40' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 flex items-center justify-center text-xl">
                      {v.sport?.icon || '🏟️'}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-sm font-semibold text-white">{v.name}</h3>
                      <p className="text-xs text-white/40 mt-0.5">{v.sport?.name}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-white/50">
                        <span className="flex items-center gap-1"><CreditCard className="w-3 h-3" /> ₹{parseFloat(v.pricePerHour)}/hr</span>
                        <span className="flex items-center gap-1"><Star className="w-3 h-3 text-amber-400" /> {parseFloat(v.rating || 0).toFixed(1)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Slots panel */}
            <div>
              {selectedVenue ? (
                <div className="glass-card p-5 sticky top-4">
                  <h2 className="text-base font-bold text-white mb-1">{selectedVenue.name}</h2>
                  <p className="text-xs text-white/40 mb-4">Select a time slot to book</p>

                  {Object.keys(slotsByDate).length === 0 ? (
                    <p className="text-white/30 text-sm text-center py-8">No slots available</p>
                  ) : Object.entries(slotsByDate).map(([date, dateSlots]) => (
                    <div key={date} className="mb-4">
                      <h3 className="text-xs font-semibold text-white/60 mb-2 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {date}
                      </h3>
                      <div className="grid grid-cols-3 gap-2">
                        {dateSlots.map((s) => (
                          <button
                            key={s.id}
                            disabled={s.isBooked || booking}
                            onClick={() => handleBook(s)}
                            className={`py-2 px-2 rounded-lg text-xs font-medium transition-all ${
                              s.isBooked
                                ? 'bg-red-500/10 text-red-400/50 cursor-not-allowed line-through'
                                : selectedSlot?.id === s.id
                                ? 'bg-emerald-500 text-white'
                                : 'bg-white/5 text-white/70 hover:bg-emerald-500/20 hover:text-emerald-300'
                            }`}
                          >
                            <Clock className="w-3 h-3 inline mr-1" />
                            {s.startTime}-{s.endTime}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
                    <span className="text-xs text-white/40">Price per hour</span>
                    <span className="text-lg font-bold text-emerald-400">₹{parseFloat(selectedVenue.pricePerHour)}</span>
                  </div>
                </div>
              ) : (
                <div className="glass-card p-12 text-center text-white/30">
                  <MapPin className="w-8 h-8 mx-auto mb-3 opacity-30" />
                  <p>Select a venue to see available slots</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* My Bookings tab */}
      {tab === 'my-bookings' && (
        <div className="space-y-3">
          {bookings.length === 0 ? (
            <div className="glass-card p-12 text-center text-white/30">No bookings yet</div>
          ) : bookings.map((b) => (
            <div key={b.id} className="glass-card p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{b.venueSlot?.venue?.name || 'Venue'}</h3>
                  <p className="text-xs text-white/40">
                    {b.venueSlot?.startTime} - {b.venueSlot?.endTime} · {new Date(b.venueSlot?.date).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-white/30 mt-0.5">₹{parseFloat(b.totalAmount)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`badge ${b.status === 'CONFIRMED' ? 'badge-success' : b.status === 'PENDING' ? 'badge-warning' : 'badge-danger'}`}>
                  {b.status}
                </span>
                {(b.status === 'PENDING' || b.status === 'CONFIRMED') && (
                  <button onClick={() => handleCancel(b.id)} className="text-red-400 hover:text-red-300 text-xs">Cancel</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
