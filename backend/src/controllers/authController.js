import User from '../models/User.js';
import { signToken } from '../utils/token.js';

const userPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  addresses: user.addresses || []
});

export const register = async (req, res) => {
  const { name, email, phone, password } = req.body;
  const exists = await User.findOne({ email });
  if (exists) return res.status(409).json({ message: 'Email already registered' });

  const user = await User.create({ name, email, phone, password });
  res.status(201).json({
    user: userPayload(user),
    token: signToken({ id: user._id, type: 'user', role: user.role })
  });
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  res.json({
    user: userPayload(user),
    token: signToken({ id: user._id, type: 'user', role: user.role })
  });
};

export const me = async (req, res) => {
  res.json({ user: userPayload(req.user) });
};

export const updateProfile = async (req, res) => {
  const { name, phone, addresses } = req.body;
  const user = await User.findById(req.user._id);

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  user.name = name || user.name;
  user.phone = phone || user.phone;
  if (addresses) {
    user.addresses = addresses;
  }

  await user.save();

  res.json({ user: userPayload(user) });
};
