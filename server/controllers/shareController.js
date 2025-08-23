// server/controllers/shareController.js
import { supabase } from '../config/supabase.js';
import crypto from "crypto";


 // Create a share link for a file

export const createShareLink = async (req, res) => {
  try {
    const { fileId } = req.params;
    const { role, expiresIn } = req.body; 

    // Generate unique token
    const shareToken = crypto.randomBytes(16).toString("hex");

    const { data, error } = await supabase
      .from("file_shares")
      .insert([
        {
          file_id: fileId,
          shared_by: null, 
          role,
          share_token: shareToken,
          expires_at: expiresIn
            ? new Date(Date.now() + expiresIn * 60 * 60 * 1000).toISOString()
            : null,
        },
      ])
      .select()
      .single();

    if (error) throw error;

    res.json({
      message: "Share link created",
      shareUrl: `${process.env.BASE_URL}/api/share/${shareToken}`,
      ...data,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


 // Access file via share token (no login required)
 
export const accessSharedFile = async (req, res) => {
  try {
    const { token } = req.params;

    const { data: share, error } = await supabase
      .from("shares")
      .select("file_id, role, expires_at")
      .eq("share_token", token)
      .single();

    if (error || !share) {
      return res.status(404).json({ error: "Invalid share link" });
    }

    // Check expiry
    if (share.expires_at && new Date(share.expires_at) < new Date()) {
      return res.status(403).json({ error: "Link expired" });
    }

    // Get file metadata
    const { data: file, error: fileErr } = await supabase
      .from("files")
      .select("file_path, mime_type")
      .eq("id", share.file_id)
      .single();

    if (fileErr || !file) {
      return res.status(404).json({ error: "File not found" });
    }

    // Generate signed URL
    const { data: signedUrlData, error: signedErr } = await supabase.storage
      .from("drive") 
      .createSignedUrl(file.file_path, 60 * 60); 

    if (signedErr) throw signedErr;

    res.json({
      role: share.role,
      signedUrl: signedUrlData.signedUrl,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


// Middleware: check file permissions
 
export const checkFilePermission = (requiredRole) => {
  return async (req, res, next) => {
    const { fileId } = req.params;
    const userId = req.user.id;

    const { data: share, error } = await supabase
      .from("shares")
      .select("role")
      .eq("file_id", fileId)
      .eq("shared_with", userId)
      .single();

    if (error || !share) {
      return res.status(403).json({ error: "No permission" });
    }

    const rolePriority = { view: 1, edit: 2, owner: 3 };
    if (rolePriority[share.role] < rolePriority[requiredRole]) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }

    next();
  };
};
