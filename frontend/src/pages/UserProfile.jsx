import { useState } from 'react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function UserProfile() {
  const { auth, setAuth } = useAuth();
  
  const [form, setForm] = useState({
    name: auth?.profile?.name || '',
    phone: auth?.profile?.phone || ''
  });
  
  const [addresses, setAddresses] = useState(auth?.profile?.addresses || []);
  const [newAddress, setNewAddress] = useState({ label: 'Home', line1: '', city: '', pincode: '' });
  
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const updateForm = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const updateNewAddress = (event) => setNewAddress((current) => ({ ...current, [event.target.name]: event.target.value }));

  const addAddress = () => {
    if (!newAddress.line1.trim() || !newAddress.city.trim() || !newAddress.pincode.trim()) {
      setError('Please fill all address fields.');
      return;
    }
    setAddresses([...addresses, { ...newAddress }]);
    setNewAddress({ label: 'Home', line1: '', city: '', pincode: '' });
    setError('');
  };

  const removeAddress = (index) => {
    setAddresses(addresses.filter((_, i) => i !== index));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    
    try {
      const { data } = await api.put('/auth/profile', {
        name: form.name,
        phone: form.phone,
        addresses
      });
      
      setAuth({ ...auth, profile: data.user });
      setNotice('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <p className="text-sm font-bold uppercase tracking-wide text-coral">My Account</p>
      <h1 className="mt-2 text-4xl font-black text-ink">Profile settings</h1>
      
      <div className="mt-8 panel p-6">
        <h2 className="text-xl font-black text-ink">Personal Information</h2>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
          <div>
            <label className="text-sm font-semibold text-zinc-600">Full Name</label>
            <input className="input mt-1" name="name" value={form.name} onChange={updateForm} placeholder="Name" required />
          </div>
          <div>
            <label className="text-sm font-semibold text-zinc-600">Phone Number</label>
            <input className="input mt-1" name="phone" value={form.phone} onChange={updateForm} placeholder="Phone" />
          </div>
          
          <div className="sm:col-span-2 mt-4 pt-4 border-t border-zinc-100">
            <h2 className="text-xl font-black text-ink mb-4">Saved Addresses</h2>
            
            <div className="grid gap-3">
              {addresses.map((addr, index) => (
                <div key={index} className="flex items-start justify-between rounded-lg border border-zinc-200 p-4">
                  <div>
                    <span className="rounded-md bg-cloud px-2 py-1 text-xs font-bold text-zinc-700">{addr.label}</span>
                    <p className="mt-2 font-medium text-ink">{addr.line1}</p>
                    <p className="text-sm text-zinc-600">{addr.city}, {addr.pincode}</p>
                  </div>
                  <button type="button" className="text-sm font-bold text-red-500 hover:text-red-700" onClick={() => removeAddress(index)}>
                    Remove
                  </button>
                </div>
              ))}
              {addresses.length === 0 && <p className="text-sm text-zinc-500">No saved addresses.</p>}
            </div>
            
            <div className="mt-4 rounded-lg bg-cloud p-4 border border-zinc-200">
              <p className="text-sm font-semibold text-ink mb-3">Add new address</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <select className="input sm:col-span-2" name="label" value={newAddress.label} onChange={updateNewAddress}>
                  <option value="Home">Home</option>
                  <option value="Work">Work</option>
                  <option value="Other">Other</option>
                </select>
                <input className="input sm:col-span-2" name="line1" value={newAddress.line1} onChange={updateNewAddress} placeholder="Street address / Apartment" />
                <input className="input" name="city" value={newAddress.city} onChange={updateNewAddress} placeholder="City" />
                <input className="input" name="pincode" value={newAddress.pincode} onChange={updateNewAddress} placeholder="PIN Code" />
                <button type="button" className="btn-secondary sm:col-span-2" onClick={addAddress}>
                  + Add Address
                </button>
              </div>
            </div>
          </div>
          
          <div className="sm:col-span-2 mt-4 pt-4 border-t border-zinc-100">
            {error && <p className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            {notice && <p className="mb-4 rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}
            <button className="btn-primary w-full" disabled={loading}>
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
