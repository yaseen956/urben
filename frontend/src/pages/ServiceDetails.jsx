import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Star, Clock, Tag, ChevronLeft } from 'lucide-react';
import api, { API_URL } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import BookingModal from '../components/BookingModal.jsx';

export default function ServiceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { auth } = useAuth();
  
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const fetchService = async () => {
      try {
        const { data } = await api.get(`/services/${id}`);
        setService(data.service);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load service details.');
      } finally {
        setLoading(false);
      }
    };
    fetchService();
  }, [id]);

  const book = () => {
    if (!auth) return navigate('/login');
    if (auth.type !== 'user') return setNotice('Use a customer account to book services.');
    setShowBookingModal(true);
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-coral border-t-transparent"></div>
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="rounded-lg border border-red-200 bg-red-50 p-6 text-red-700">{error || 'Service not found.'}</p>
        <Link to="/services" className="mt-6 inline-flex text-sm font-bold text-coral hover:text-coral/80">
          ← Back to services
        </Link>
      </div>
    );
  }

  const imageUrl = service.image?.startsWith('/uploads') ? `${API_URL}${service.image}` : service.image;

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/services" className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-500 hover:text-coral transition-colors">
        <ChevronLeft size={16} /> Back to all services
      </Link>
      
      {notice && <p className="mt-4 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">{notice}</p>}

      <div className="mt-6 panel overflow-hidden bg-white">
        <div className="grid md:grid-cols-2">
          {/* Image Section */}
          <div className="relative h-64 md:h-full min-h-[300px]">
            <img 
              src={imageUrl} 
              alt={service.title} 
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute top-4 left-4">
              <span className="rounded-md bg-white/90 backdrop-blur px-3 py-1 text-xs font-black uppercase tracking-wide text-coral shadow-sm">
                {service.category}
              </span>
            </div>
          </div>

          {/* Content Section */}
          <div className="p-6 sm:p-8 md:p-10 flex flex-col">
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-3xl font-black text-ink leading-tight">{service.title}</h1>
              <span className="flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-sm font-bold text-emerald-700">
                <Star size={16} fill="currentColor" /> {service.rating}
              </span>
            </div>

            <p className="mt-6 text-base text-zinc-600 leading-relaxed whitespace-pre-wrap flex-1">
              {service.description}
            </p>

            {service.tags && service.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {service.tags.map(tag => (
                  <span key={tag} className="inline-flex items-center gap-1 rounded-md bg-cloud px-2.5 py-1 text-xs font-semibold text-zinc-600">
                    <Tag size={12} /> {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-8 pt-8 border-t border-zinc-100 flex items-end justify-between">
              <div>
                <div className="flex items-center gap-2 text-zinc-500 mb-2">
                  <Clock size={16} />
                  <span className="text-sm font-medium">{service.duration}</span>
                </div>
                <p className="text-4xl font-black text-ink">Rs. {service.price}</p>
              </div>
              <button className="btn-primary px-8 py-3 text-base" onClick={book}>
                Book Now
              </button>
            </div>
          </div>
        </div>
      </div>

      {showBookingModal && (
        <BookingModal
          service={service}
          onClose={() => setShowBookingModal(false)}
          onBooked={(result) => {
            setShowBookingModal(false);
            navigate(`/tracking/${result.booking._id}`, {
              state: { notifiedTechnicians: result.notifiedTechnicians || result.booking.broadcastedTo?.length || 0 }
            });
          }}
        />
      )}
    </section>
  );
}
