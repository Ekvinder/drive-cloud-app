// middleware/authMiddleware.js
import { supabase } from "../config/supabase.js";

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "No token provided" });
    }

    const token = authHeader.split(" ")[1];

    // Verify token with Supabase Auth
    const { data, error } = await supabase.auth.getUser(token);

    if (error) {
      console.error("Token verification error:", error);
      return res.status(401).json({ error: "Invalid token" });
    }

    if (!data?.user) {
      return res.status(401).json({ error: "User not found" });
    }

    // Set user info in request
    req.user = {
      id: data.user.id,
      email: data.user.email,
      ...data.user.user_metadata // Include any additional metadata
    };
    
    next();
  } catch (err) {
    console.error("Auth middleware error:", err);
    res.status(500).json({ error: "Server error" });
  }
};




