import { supabase } from "../config/supabase.js";
import mime from "mime-types";
import { v4 as uuidv4 } from "uuid";


// Upload file
export const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const fileExt = mime.extension(req.file.mimetype);
    const uniqueName = `${uuidv4()}.${fileExt}`;

    // Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from("drive")
      .upload(uniqueName, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false
      });

    if (uploadError) {
      return res.status(500).json({ message: uploadError.message });
    }

    // Save metadata in DB
    const { data, error: dbError } = await supabase
      .from("files")
      .insert([
        {
          name: req.file.originalname,
          size: req.file.size,
          type: req.file.mimetype,
          path: uniqueName,
          user_id: req.user.id
        }
      ])
      .select()
      .single();

    if (dbError) {
      return res.status(500).json({ message: dbError.message });
    }

    res.status(201).json({ message: "File uploaded successfully", file: data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
  
};

// GET FILE BY ID
export const getFileById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (!id) {
      return res.status(400).json({ error: "File ID is required" });
    }

    const { data: file, error } = await supabase
      .from("files")
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .or('is_deleted.is.null,is_deleted.eq.false')
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    if (!file) {
      return res.status(404).json({ error: "File not found" });
    }

    // Try to include a signed URL for direct access if path is present
    let signedUrl = null;
    if (file.path) {
      const { data: signedData, error: signedErr } = await supabase.storage
        .from("drive")
        .createSignedUrl(file.path, 60 * 60);
      if (!signedErr) {
        signedUrl = signedData?.signedUrl || null;
      }
    }

    return res.status(200).json({ file, signedUrl });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

//GET ALL FILES
export const getFiles = async (req, res) => {
  try {
    console.log('=== GET FILES REQUEST ===');
    console.log('User from request:', req.user);
    
    const userId = req.user?.id;
    if (!userId) {
      console.error('No user ID found in request');
      return res.status(401).json({ error: "User ID not found" });
    }

    const { page = 1, limit = 10 } = req.query;
    console.log('Query params:', { page, limit, userId });

    const start = (page - 1) * limit;
    const end = start + parseInt(limit) - 1;
    
    console.log('Making Supabase query...');
    const { data, error } = await supabase
      .from("files")
      .select("*")
      .eq("user_id", userId)
      .eq("is_deleted", false)
      .order("created_at", { ascending: false })
      .range(start, end);

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({ error: error.message });
    }

    console.log('Files retrieved:', data?.length || 0);
    console.log('First file (if any):', data?.[0]);
    
    res.status(200).json({
      page: parseInt(page),
      limit: parseInt(limit),
      files: data || [],
    });

  } catch (err) {
    console.error('Get files error:', err);
    console.error('Error stack:', err.stack);
    res.status(500).json({ error: err.message });
  }
};

//RENAME FILE
export const renameFile = async (req, res) => {
  try {
    
    const { id } = req.params; 
    const { newName } = req.body; 

    if (!id) {
      return res.status(400).json({ error: "File ID is required" });
    }

    // Convert id to number if it's a string (UUIDs will remain strings)
    const fileId = isNaN(id) ? id : parseInt(id);
    console.log('Original ID:', id, 'Converted ID:', fileId);

    if (!newName) {
      return res.status(400).json({ error: "New name is required" });
    }

    console.log('Rename file request:', { id, newName, user: req.user });

    // Debug: Check what files exist for this user
    const { data: allUserFiles, error: debugError } = await supabase
      .from("files")
      .select("id, name, user_id, is_deleted")
      .eq("user_id", req.user.id);
    
    console.log('All files for user:', allUserFiles);
    console.log('Debug error:', debugError);

    // Debug: Check if the file exists at all (regardless of user)
    const { data: fileExists, error: fileCheckError } = await supabase
      .from("files")
      .select("id, name, user_id, is_deleted")
      .eq("id", fileId);
    
    console.log('File exists check:', fileExists);
    console.log('File check error:', fileCheckError);

    // First check if the file exists and belongs to the user
    console.log('Checking file with ID:', fileId, 'for user:', req.user.id);
    const { data: existingFile, error: checkError } = await supabase
      .from("files")
      .select("*")
      .eq("id", fileId)
      .eq("user_id", req.user.id)
      .or('is_deleted.is.null,is_deleted.eq.false')
      .maybeSingle();

    console.log('File check result:', { existingFile, checkError });

    if (checkError) {
      console.log('File check error:', checkError);
      // proceed to handle below as not found
    }

    if (!existingFile) {
      return res.status(404).json({ error: "File not found or you don't have permission to rename it" });
    }

    // Now update the file name
    const { data, error } = await supabase
      .from("files")
      .update({ name: newName })
      .eq("id", fileId)
      .eq('user_id', req.user.id)
      .select()
      .maybeSingle();

    if (error) {
      console.log('Update error:', error);
      throw error;
    }

    if (!data) {
      return res.status(404).json({ error: "File not found after update" });
    }

    console.log('File renamed successfully:', data);
    res.json({ message: "File renamed", file: data });
  } catch (err) {
    console.log('Error in renameFile:', err);
    res.status(500).json({ error: err.message });
  }
};

//SOFT DELETE FILE
export const deleteFile = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ error: "File ID is required" });
    }

    console.log('Delete file request:', { id, user: req.user });

    // First check if the file exists and belongs to the user
    const { data: existingFile, error: checkError } = await supabase
      .from("files")
      .select("*")
      .eq("id", id)
      .eq("user_id", req.user.id)
      .or('is_deleted.is.null,is_deleted.eq.false')
      .maybeSingle();

    if (checkError) {
      console.log('File check error:', checkError);
      // proceed to handle below as not found
    }

    if (!existingFile) {
      return res.status(404).json({ error: "File not found or you don't have permission to delete it" });
    }

    // Now soft delete the file
    const { data, error } = await supabase
      .from("files")
      .update({ is_deleted: true })
      .eq("id", id)
      .eq("user_id", req.user.id)
      .select()
      .maybeSingle();

    if (error) {
      console.log('Delete error:', error);
      throw error;
    }

    if (!data) {
      return res.status(404).json({ error: "File not found after delete" });
    }

    console.log('File deleted successfully:', data);
    res.json({ message: "File moved to trash", file: data });
  } catch (err) {
    console.log('Error in deleteFile:', err);
    res.status(500).json({ error: err.message });
  }
};

//CREATE FOLDER
export const createFolder = async (req, res) => {
  try {
    const { name, parent_id } = req.body;

    console.log('Create folder request:', { name, parent_id, user: req.user });

    if (!name) {
      return res.status(400).json({ error: "Folder name is required" });
    }

    // Ensure protect middleware added req.user
    const userId = req.user?.id;
    if (!userId) {
      console.log('No user ID found in request:', req.user);
      return res.status(401).json({ error: "Unauthorized" });
    }

    console.log('Creating folder with user_id:', userId);

    const { data, error } = await supabase
      .from("folders")
      .insert([
        {
          name,
          parent_id: parent_id || null,
          user_id: userId
        }
      ])
      .select()
      .single();

    if (error) {
      console.log('Supabase error:', error);
      throw error;
    }

    console.log('Folder created successfully:', data);
    res.status(201).json(data);
  } catch (error) {
    console.log('Error in createFolder:', error);
    res.status(500).json({ error: error.message });
  }
};

//GET  FOLDERS
export const getFolders = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("folders")
      .select("*")
      .eq("user_id", req.user.id);

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

//GET TRASH
export const getTrash = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("files")
      .select("*")
      .eq("user_id", req.user.id)
      .eq("is_deleted", true);

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Search files & folders
export const searchItems = async (req, res) => {
  const { query } = req.query;
  const userId = req.user.id;

  if (!query) {
    return res.status(400).json({ error: "Search query is required" });
  }

  try {
    // Search in files
    const { data: files, error: fileError } = await supabase
      .from("files")
      .select("*")
      .eq("user_id", userId)
      .ilike("name", `%${query}%`);

    if (fileError) throw fileError;

    // Search in folders
    const { data: folders, error: folderError } = await supabase
      .from("folders")
      .select("*")
      .eq("user_id", userId)
      .ilike("name", `%${query}%`);

    if (folderError) throw folderError;

    res.status(200).json({
      files: files || [],
      folders: folders || [],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

