// src/PAGES/Upload.jsx
import React, { useState } from "react";
import { supabase } from "../supabaseClient";
import { useAuth } from "../context/AuthContext";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Sidebar from "../components/Sidebar";

export default function Upload() {
  const { user } = useAuth();
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({}); // { [file.name]: "status text" }

  const handleDrop = (e) => {
    e.preventDefault();
    const dropped = Array.from(e.dataTransfer.files || []);
    setFiles((prev) => [...prev, ...dropped]);
  };

  const handleDragOver = (e) => e.preventDefault();

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...selected]);
  };

  

  const handleUploadAll = async () => {
     if (!files || files.length === 0) {
    alert("Please select files first.");
    return;
  }

  if (!user) {
    alert("User not authenticated!");
    return;
  }

  setUploading(true);

  for (const file of files) {
    const filePath = `${user.id}/${Date.now()}_${file.name}`;

    const {data:uploadData, error: uploadError } = await supabase.storage
      .from("drive")
      .upload(`${user.id}/${Date.now()}_${file.name}`, file);

    if (uploadError) {
      console.error("Upload error:", uploadError.message);
      continue;
    }
   const path = uploadData.path;
    await supabase.from("files").insert([
      {
        user_id: user.id,
        name: file.name,
        path: path,
        size: file.size,
        type: file.type,
      },
    ]);

    console.log("File uploaded:", filePath);
  }

  alert("All files uploaded successfully!");
  setFiles([]);
  setUploading(false);

    
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white flex">
      <Sidebar />

      <div className="flex-1 flex flex-col">
        <Header />

        <main className="p-6 flex-1">
          <div className="mb-6 text-gray-400">Home / Upload</div>

          {/* Drag & Drop Zone */}
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            className="border-2 border-dashed border-gray-700 rounded-xl p-12 flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 transition"
          >
            <p className="text-lg">Drag & Drop files here</p>
            <p className="text-sm text-gray-400 mt-2">or click below to browse</p>
            <input type="file" multiple onChange={handleFileSelect} className="mt-4" />
          </div>

          {/* File Preview List */}
          {files.length > 0 && (
            <div className="mt-8">
              <h3 className="text-xl font-semibold mb-4">Files to Upload</h3>
              <ul className="space-y-3">
                {files.map((file, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between bg-gray-900 px-4 py-3 rounded-lg border border-gray-800"
                  >
                    <span className="truncate">{file.name}</span>
                    <span className="text-sm text-gray-400">
                      {progress[file.name] || "⏳ Pending"}
                    </span>
                  </li>
                ))}
              </ul>

              <button
                onClick={handleUploadAll}
                disabled={uploading}
                className="mt-6 bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-lg shadow text-white font-medium disabled:opacity-50"
              >
                {uploading ? "Uploading…" : "Upload All"}
              </button>
            </div>
          )}
        </main>

        <Footer />
      </div>
    </div>
  );
}
