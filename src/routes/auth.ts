import express from 'express';
import passport from 'passport';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import authMiddleware from '../middleware/authMiddleware.js';
import { supabase } from '../lib/supabase.js';

const router = express.Router();

// 🔹 Email/Password Register
router.post('/register', async (req, res) => {
  const { email, password, displayName } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters long' });
  }
  try {
    const { data: existingUser } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const isAdmin = email === 's98646478s@gmail.com' || email === 'admin@gmail.com';
    
    const { data: user, error: createError } = await supabase
      .from('users')
      .insert({
        email,
        password: hashedPassword,
        display_name: displayName || email.split('@')[0],
        role: isAdmin ? 'admin' : 'user',
      })
      .select()
      .single();

    if (createError) throw createError;

    const secret = process.env.JWT_SECRET || 'secret';
    if (!process.env.JWT_SECRET) {
      console.warn('Warning: JWT_SECRET is not defined in .env file. Using default "secret"');
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, displayName: user.display_name, role: user.role },
      secret,
      { expiresIn: '7d' }
    );

    res.json({ token, user });
  } catch (err: any) {
    console.error('Registration Error ❌:', err);
    res.status(500).json({ message: 'Error creating user', details: err.message });
  }
});

// 🔹 Email/Password Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (!user || error) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    if (!user.password && user.google_id) {
      return res.status(400).json({ message: 'This account was created using Google. Please sign in with Google.' });
    }

    if (!user.password) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, displayName: user.display_name, photoURL: user.photo_url, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    res.json({ token, user });
  } catch (err: any) {
    console.error('Login Error ❌:', err);
    res.status(500).json({ message: 'Error logging in', details: err.message });
  }
});

// 🔹 Google Login
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get('/protected', authMiddleware, (req: any, res) => {
  res.json({
    message: 'Protected route accessed ✅',
    user: req.user,
  });
});

// 🔹 Callback
router.get(
  '/google/callback',
  passport.authenticate('google', { session: false }),
  (req: any, res) => {
    const token = jwt.sign(
      { userId: req.user.id, email: req.user.email, displayName: req.user.display_name, photoURL: req.user.photo_url, role: req.user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    // Instead of res.json, redirect to frontend with token
    const frontendUrl = process.env.APP_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}?token=${token}`);
  }
);

export default router;
