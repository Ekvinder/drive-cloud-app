// src/hooks/useFileFilters.js
import { useState, useMemo } from "react";

export default function useFileFilters(files) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("date"); // default sort
  const [sortOrder, setSortOrder] = useState("desc");

  const filteredFiles = useMemo(() => {
    let result = files;

    // ✅ Search filter
    if (search) {
      result = result.filter((f) =>
        f.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    // ✅ Sorting
    result = [...result].sort((a, b) => {
      if (sortBy === "name") {
        return sortOrder === "asc"
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      } else if (sortBy === "size") {
        return sortOrder === "asc" ? a.size - b.size : b.size - a.size;
      } else if (sortBy === "date") {
        return sortOrder === "asc"
          ? new Date(a.created_at) - new Date(b.created_at)
          : new Date(b.created_at) - new Date(a.created_at);
      }
      return 0;
    });

    return result;
  }, [files, search, sortBy, sortOrder]);

  return {
    search,
    setSearch,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    filteredFiles,
  };
}
