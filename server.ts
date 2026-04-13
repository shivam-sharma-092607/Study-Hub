import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import cors from 'cors';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import authRoutes from './src/routes/auth.js';
import dataRoutes from './src/routes/data.js';
import { supabase } from './src/lib/supabase.js';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize Supabase Admin Check
  try {
    const adminEmail = 'admin@gmail.com';
    const { data: admin, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', adminEmail)
      .single();

    if (!admin && !error) {
      const hashedPassword = await bcrypt.hash('admin', 10);
      const { error: createError } = await supabase
        .from('users')
        .insert({
          email: adminEmail,
          password: hashedPassword,
          display_name: 'Admin',
          role: 'admin'
        });
      
      if (createError) console.error('Error creating default admin:', createError);
      else console.log('Default Admin Created ✅');
    } else if (error) {
      if (error.code === 'PGRST116') {
        // This is fine, it just means no admin user was found
        console.log('Connected to Supabase ✅ (No admin user found, creating one...)');
      } else if (error.message.includes("Could not find the table 'public.users'")) {
        console.error('❌ Supabase Error: Table "users" not found.');
        console.error('👉 ACTION REQUIRED: Please run the SQL schema in /supabase_schema.sql in your Supabase SQL Editor.');
      } else {
        console.error('Supabase connection error ❌:', error.message);
      }
    } else {
      console.log('Connected to Supabase ✅');
    }
  } catch (err: any) {
    console.error('Supabase initialization error ❌:', err.message);
  }

  // Passport configuration
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID || '',
        clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
        callbackURL: `${process.env.APP_URL || 'http://localhost:3000'}/api/auth/google/callback`,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0].value;
          console.log('Google Login Attempt:', email);

          // 1. Try to find by googleId
          let { data: user, error: findError } = await supabase
            .from('users')
            .select('*')
            .eq('google_id', profile.id)
            .single();

          // 2. If not found, try to find by email
          if (!user && email) {
            const { data: emailUser } = await supabase
              .from('users')
              .select('*')
              .eq('email', email)
              .single();
            
            user = emailUser;
            if (user) {
              // Link Google account to existing email account
              const { data: updatedUser } = await supabase
                .from('users')
                .update({ 
                  google_id: profile.id,
                  photo_url: user.photo_url || profile.photos?.[0].value
                })
                .eq('id', user.id)
                .select()
                .single();
              user = updatedUser;
              console.log('Linked Google account to existing email:', email);
            }
          }

          // 3. If still not found, create new user
          if (!user) {
            const isAdmin = email === 's98646478s@gmail.com' || email === 'admin@gmail.com';
            const { data: newUser, error: createError } = await supabase
              .from('users')
              .insert({
                google_id: profile.id,
                email: email,
                display_name: profile.displayName,
                photo_url: profile.photos?.[0].value,
                role: isAdmin ? 'admin' : 'user',
              })
              .select()
              .single();
            
            if (createError) throw createError;
            user = newUser;
            console.log(`New User Created via Google (${isAdmin ? 'Admin' : 'User'}):`, user?.email);
          }
          return done(null, user);
        } catch (err: any) {
          console.error('Google Strategy Error ❌:', err.message);
          return done(err as Error);
        }
      }
    )
  );

  if (!process.env.JWT_SECRET) {
    console.warn('⚠️  WARNING: JWT_SECRET is not set in .env. Using default "secret" (insecure for production).');
  }

  app.use(cors());
  app.use(express.json());
  app.use(passport.initialize());

  // API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/data', dataRoutes);

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
