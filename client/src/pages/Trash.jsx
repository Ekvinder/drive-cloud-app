// src/PAGES/Trash.jsx
import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { useAuth } from "../context/AuthContext";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Sidebar from "../components/Sidebar";
import FileCard from "../components/FileCard";

export default function Trash() {
  const { user } = useAuth();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTrash = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("files")
      .select("id, user_id, name, path, size, type, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Fetch trash error:", error.message);
      setFiles([]);
    } else {
      setFiles((data || []).filter((f) => f.path?.includes("/trash/")));
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user?.id) fetchTrash();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  return (
    <div className="min-h-screen bg-gray-900 text-white flex">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="p-6">
          <h2 className="text-2xl font-semibold mb-6">Trash</h2>

          {loading ? (
            <p className="text-gray-400">Loading…</p>
          ) : files.length === 0 ? (
            <p className="text-gray-400">Trash is empty.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {files.map((file) => (
                <FileCard
                  key={file.id}
                  file={file}
                  userId={user.id}
                  onChange={fetchTrash}
                  onPreview={() => {}} // usually don’t preview from trash
                />
              ))}
            </div>
          )}
        </main>
        <Footer />
      </div>
    </div>
  );
}
