import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api.js';

const CANCELLABLE = ['pending', 'paid', 'broadcasted', 'assigned', 'accepted', 'on_the_way'];
const REVIEWABLE_STATUSES = ['completed', 'Completed'];

function CancelFlow({ bookingId, onCancelled }) {
  const [step, setStep] = useState('idle'); // idle | requested | verifying
  const [otp, setOtp] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const requestOtp = async () => {
    setError('');
    try {
      await api.post(`/book/${bookingId}/cancel/request`);
      setStep('requested');
      setNotice('OTP sent. Check console / email for the code.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to request OTP');
    }
  };

  const verifyOtp = async () => {
    setError('');
    try {
      await api.post(`/book/${bookingId}/cancel/verify`, { otp });
      setStep('idle');
      setNotice('Booking cancelled.');
      onCancelled();
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid OTP');
    }
  };

  if (step === 'idle') {
    return (
      <button
        className="mt-2 inline-flex rounded-md border border-red-200 px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-50"
        onClick={requestOtp}
      >
        Cancel booking
      </button>
    );
  }

  return (
    <div className="mt-2 grid gap-2">
      {notice && <p className="text-xs text-emerald-600">{notice}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <input
          className="input max-w-32 text-sm"
          placeholder="Enter OTP"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
        />
        <button
          className="rounded-md bg-red-600 px-3 py-2 text-sm font-bold text-white hover:bg-red-700"
          onClick={verifyOtp}
        >
          Confirm
        </button>
        <button
          className="rounded-md border border-zinc-200 px-3 py-2 text-sm font-bold text-zinc-600"
          onClick={() => setStep('idle')}
        >
          Back
        </button>
      </div>
    </div>
  );
}

function ReviewForm({ bookingId, existingReview, onReviewed }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(existingReview?.rating || 5);
  const [comment, setComment] = useState(existingReview?.comment || '');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  if (existingReview?.rating) {
    return (
      <p className="mt-2 text-xs text-zinc-500">
        ★ {existingReview.rating}/5 — {existingReview.comment || 'Reviewed'}
      </p>
    );
  }

  if (!open) {
    return (
      <button
        className="mt-2 inline-flex rounded-md border border-amber-200 px-3 py-2 text-sm font-bold text-amber-700 hover:bg-amber-50"
        onClick={() => setOpen(true)}
      >
        Leave a review
      </button>
    );
  }

  const submit = async () => {
    setError('');
    try {
      await api.post(`/book/${bookingId}/review`, { rating: Number(rating), comment });
      setNotice('Review submitted!');
      setOpen(false);
      onReviewed();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit review');
    }
  };

  return (
    <div className="mt-2 grid gap-2">
      {notice && <p className="text-xs text-emerald-600">{notice}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex items-center gap-2">
        <label className="text-xs font-bold text-zinc-600">Rating:</label>
        <select className="input max-w-20 text-sm" value={rating} onChange={(e) => setRating(e.target.value)}>
          {[5, 4, 3, 2, 1].map((r) => (<option key={r} value={r}>{r} ★</option>))}
        </select>
      </div>
      <input
        className="input text-sm"
        placeholder="Comment (optional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <div className="flex gap-2">
        <button
          className="rounded-md bg-amber-500 px-3 py-2 text-sm font-bold text-white hover:bg-amber-600"
          onClick={submit}
        >
          Submit
        </button>
        <button
          className="rounded-md border border-zinc-200 px-3 py-2 text-sm font-bold text-zinc-600"
          onClick={() => setOpen(false)}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

export default function BookingHistory() {
  const [bookings, setBookings] = useState([]);

  const load = () => {
    api.get('/book/user').then(({ data }) => setBookings(data.bookings));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <p className="text-sm font-bold uppercase tracking-wide text-coral">History</p>
      <h1 className="mt-2 text-4xl font-black text-ink">My bookings</h1>
      <div className="mt-8 grid gap-4">
        {bookings.map((booking) => (
          <article className="panel p-5" key={booking._id}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-xl font-black text-ink">{booking.service?.title}</h2>
                <p className="mt-1 text-sm text-zinc-600">
                  {new Date(booking.scheduledDate).toLocaleDateString()} at {booking.timeSlot}
                </p>
                <p className="mt-1 text-sm text-zinc-500">{booking.address}</p>
                {booking.technician && <p className="mt-2 text-sm text-zinc-600">Technician: {booking.technician.name}</p>}
                {CANCELLABLE.includes(booking.status) && (
                  <CancelFlow bookingId={booking._id} onCancelled={load} />
                )}
                {REVIEWABLE_STATUSES.includes(booking.status) && (
                  <ReviewForm bookingId={booking._id} existingReview={booking.review} onReviewed={load} />
                )}
              </div>
              <div className="text-left sm:text-right">
                <span className="rounded-md bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-700">{booking.status}</span>
                <p className="mt-3 text-xl font-black text-ink">Rs. {booking.price}</p>
                <p className="text-xs uppercase text-zinc-500">{booking.paymentStatus}</p>
                <Link className="mt-3 inline-flex rounded-md border border-zinc-200 px-3 py-2 text-sm font-bold text-ink hover:border-coral hover:text-coral" to={`/tracking/${booking._id}`}>
                  Track live
                </Link>
              </div>
            </div>
          </article>
        ))}
        {bookings.length === 0 && <p className="panel p-8 text-center text-zinc-500">Your bookings will appear here.</p>}
      </div>
    </section>
  );
}
