import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import passport from "passport";
import session from "express-session";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";

import authRoutes from './routes/authRoutes.js';
import fileRoutes from './routes/fileRoutes.js';
import shareRoutes from './routes/shareRoutes.js';
import { supabase } from './config/supabase.js';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(session({ secret: "secret", resave: false, saveUninitialized: true }));
app.use(passport.initialize());
app.use(passport.session());


passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.URL_PORT,
    },
    async (accessToken, refreshToken, profile, done) => {
      // Check if user exists
      const { data: existingUser } = await supabase
        .from("users")
        .select("*")
        .eq("email", profile.emails[0].value)
        .single();

      if (!existingUser) {
        const { data: newUser } = await supabase
          .from("users")
          .insert([
            { name: profile.displayName, email: profile.emails[0].value, password: "" },
          ])
          .select()
          .single();
        return done(null, newUser);
      }
      return done(null, existingUser);
    }
  )
);

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

app.get("/auth/google", passport.authenticate("google", { scope: ["profile", "email"] }));

app.get(
  "/auth/google/callback",
  passport.authenticate("google", { failureRedirect: "/" }),
  (req, res) => {
    res.send("Google login successful 🚀");
  }
);

app.use("/api/auth", authRoutes);
app.use("/api/files",fileRoutes);
app.use("/api/share",shareRoutes);

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
