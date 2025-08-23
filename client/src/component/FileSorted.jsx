import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import FileFilters from "./fileFilters";
import useFileFilters from "../hooks/useFileFilters";

export default function FileSorted() {
  const [files, setFiles] = useState([]);
  const {
    search,
    setSearch,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    filteredFiles,
  } = useFileFilters(files);

  useEffect(() => {
    const fetchFiles = async () => {
      const { data, error } = await supabase
        .from("files")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error) setFiles(data);
    };
    fetchFiles();
  }, []);

  return (
    <div className="p-6 text-white">
      <h2 className="text-2xl font-semibold mb-4">All Files</h2>

      {/* Filters */}
      <FileFilters
        search={search}
        setSearch={setSearch}
        sortBy={sortBy}
        setSortBy={setSortBy}
        sortOrder={sortOrder}
        setSortOrder={setSortOrder}
      />

      {/* Files List */}
      <ul className="space-y-3">
        {filteredFiles.map((file) => (
          <li
            key={file.id}
            className="bg-gray-800 px-4 py-3 rounded-lg flex justify-between items-center"
          >
            <span>{file.name}</span>
            <span className="text-gray-400 text-sm">{file.size} KB</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
