import { useEffect, useState } from "react";
import { useApi } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import FileCard from "../components/FileCard"; 
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import Footer from "../components/Footer";

export default function AllFiles() {
  const { apiFetch } = useApi();
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFiles = async () => {
    if (!user || !token) {
      console.log("No user or token found, redirecting to login");
      navigate("/login");
      return;
    }

    setLoading(true);
    try {
      const data = await apiFetch("/files/");
      setFiles(data.files || []);
    } catch (err) {
      console.error("Fetch error:", err);
      if (err.message.includes("No authentication token")) {
        navigate("/login");
      }
      setFiles([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchFiles();
  }, [user, token]);

  return (
    <div className="min-h-screen bg-gray-950 text-white flex">
      <Sidebar/>
      <div className="flex-1 flex flex-col">
        <Header />
<main className="p-6 flex-1">
             <h2 className="text-2xl font-bold text-white mb-6">All Files</h2>

       {loading ? (
         <div className="flex justify-center items-center h-40">
           <p className="text-gray-400 animate-pulse">Loading files...</p>
         </div>
       ) : Array.isArray(files) && files.length > 0 ? (
         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
           {files.map((file) => (
             <FileCard key={file.id} file={file} />
           ))}
         </div>
       ) : (
         <div className="flex flex-col items-center justify-center h-40 text-gray-400">
           <svg
             xmlns="http://www.w3.org/2000/svg"
             className="h-12 w-12 mb-2 text-gray-500"
             fill="none"
             viewBox="0 0 24 24"
             stroke="currentColor"
             strokeWidth="1.5"
           >
             <path
               strokeLinecap="round"
               strokeLinejoin="round"
               d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V7m-4 4h.01M12 17h.01M12 7h.01M8 11h.01M16 11h.01"
             />
           </svg>
           <p>No files found</p>
         </div>
       )}
      </main>
       <Footer />
      </div>
     
    </div>
  );
}
