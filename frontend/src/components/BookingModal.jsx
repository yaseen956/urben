import { useEffect, useState } from 'react';
import api from '../services/api.js';
import LocationInput, { composeAddress } from './LocationInput.jsx';

// Pre-load Razorpay script immediately so it is ready by the time user clicks Pay
const loadRazorpay = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error('Failed to load Razorpay. Check your internet connection and try again.'));
    document.body.appendChild(script);
  });

export default function BookingModal({ service, onClose, onBooked }) {
  const [form, setForm] = useState({
    scheduledDate: '',
    timeSlot: '10:00 AM - 12:00 PM',
    address: '',
    houseNumber: '',
    landmark: '',
    lat: '',
    lng: '',
    paymentMethod: 'razorpay'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [nearby, setNearby] = useState({ technicians: [], closestTechnician: null, radiusKm: 10 });

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  // Pre-load Razorpay script as soon as the modal opens
  useEffect(() => { loadRazorpay().catch(() => null); }, []);

  useEffect(() => {
    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setNearby({ technicians: [], closestTechnician: null, radiusKm: 10 });
      return undefined;
    }

    let cancelled = false;
    const fetchNearby = async () => {
      try {
        const { data } = await api.get('/technicians/nearby', {
          params: {
            lat,
            lng,
            serviceName: service.title
          }
        });
        if (!cancelled) setNearby(data);
      } catch {
        if (!cancelled) setNearby({ technicians: [], closestTechnician: null, radiusKm: 10 });
      }
    };

    fetchNearby();
    const timer = window.setInterval(fetchNearby, 10000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [form.lat, form.lng, service.title]);

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const locationForm = form;

      // Validate date
      if (!locationForm.scheduledDate) {
        setError('Please select a service date.');
        setLoading(false);
        return;
      }

      // Validate address — must have at least a text address (lat/lng optional for manual entry)
      const composedAddress = composeAddress(locationForm);
      if (!composedAddress.trim()) {
        setError('Please enter your service address.');
        setLoading(false);
        return;
      }

      // lat/lng: use detected coords or fallback to 0,0 if user typed address manually
      // The backend dispatch will still work (it will find no nearby technicians if coords are 0,0)
      const lat = Number.isFinite(Number(locationForm.lat)) ? Number(locationForm.lat) : 0;
      const lng = Number.isFinite(Number(locationForm.lng)) ? Number(locationForm.lng) : 0;

      const bookingPayload = {
        ...locationForm,
        address: composedAddress,
        lat,
        lng
      };

      // Ensure Razorpay is loaded
      await loadRazorpay();

      // Create Razorpay order
      let order;
      try {
        const orderRes = await api.post('/create-order', { amount: service.price });
        order = orderRes.data;
      } catch (err) {
        setError(err.response?.data?.message || 'Could not create payment order. Please try again.');
        setLoading(false);
        return;
      }

      const options = {
        key: order.key || 'rzp_test_SezbjtH8ncDTmO',
        amount: order.amount,
        currency: order.currency,
        name: 'Urben Solution',
        description: service.title,
        order_id: order.orderId,
        handler: async (response) => {
          try {
            const { data } = await api.post('/verify-payment', {
              ...response,
              booking: { ...bookingPayload, serviceId: service._id }
            });
            onBooked(data);
          } catch (err) {
            setError(err.response?.data?.message || 'Payment was successful but booking could not be saved. Contact support.');
            setLoading(false);
          }
        },
        prefill: {},
        modal: {
          ondismiss: () => setLoading(false)
        },
        theme: { color: '#fb5d4f' }
      };

      const checkout = new window.Razorpay(options);
      checkout.on('payment.failed', (response) => {
        setError(response.error?.description || 'Payment failed. Please try again.');
        setLoading(false);
      });
      checkout.open();
    } catch (err) {
      setError(err.message || err.response?.data?.message || 'Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 px-4">
      <form className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-lg bg-white p-6 shadow-xl" onSubmit={submit}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-coral">Book service</p>
            <h2 className="mt-1 text-2xl font-black text-ink">{service.title}</h2>
          </div>
          <button type="button" className="rounded-md border border-zinc-200 px-3 py-1 text-sm" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="mt-6 grid gap-4">
          <input className="input" type="date" name="scheduledDate" value={form.scheduledDate} onChange={update} required />
          <select className="input" name="timeSlot" value={form.timeSlot} onChange={update}>
            <option>10:00 AM - 12:00 PM</option>
            <option>12:00 PM - 02:00 PM</option>
            <option>04:00 PM - 06:00 PM</option>
            <option>06:00 PM - 08:00 PM</option>
          </select>
          <LocationInput label="Service address" value={form} onChange={setForm} />
          <select className="input" name="paymentMethod" value={form.paymentMethod} onChange={update}>
            <option value="razorpay">Razorpay</option>
          </select>
          {!!nearby.technicians.length && (
            <div className="rounded-lg bg-cloud p-4 text-sm text-zinc-700">
              <p className="font-bold text-ink">
                {nearby.eligibleTechnicians?.length || 0} eligible technician{nearby.eligibleTechnicians?.length === 1 ? '' : 's'} within {nearby.radiusKm} km
              </p>
              {nearby.closestTechnician && (
                <p className="mt-1">
                  Closest: <span className="font-semibold">{nearby.closestTechnician.name}</span> ({nearby.closestTechnician.distanceKm} km, rating {nearby.closestTechnician.rating || 'new'})
                </p>
              )}
            </div>
          )}
        </div>
        {error && <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button className="btn-primary mt-6 w-full" disabled={loading}>
          {loading ? 'Opening payment...' : `Pay Now Rs. ${service.price}`}
        </button>
      </form>
    </div>
  );
}
