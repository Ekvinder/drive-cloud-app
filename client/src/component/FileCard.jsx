// src/components/FileCard.jsx
import { useState } from "react";
import {
  downloadToBrowser,
  moveToTrash,
  restoreFromTrash,
  deleteForever,
  listVersions,
  replaceWithNewVersion,
  revertVersion,
  getSignedUrl,
} from "../utils/fileActions";
import { Eye, Download, Trash2, RotateCw, History, FilePenLine } from "lucide-react";

export default function FileCard({ file, userId, onPreview, onChange }) {
  const [showVersions, setShowVersions] = useState(false);
  const [versions, setVersions] = useState([]);
  const inTrash = file.path?.includes("/trash/");

  const handlePreview = async () => {
    // get a signed url and pass it up to your universal preview modal
    const url = await getSignedUrl(file.path);
    onPreview(url, file);
  };

  const handleDownload = async () => {
    await downloadToBrowser(file);
  };

  const handleMoveToTrash = async () => {
    await moveToTrash(file, userId);
    onChange?.();
  };

  const handleRestore = async () => {
    await restoreFromTrash(file, userId);
    onChange?.();
  };

  const handleDeleteForever = async () => {
    if (confirm("Delete forever? This cannot be undone.")) {
      await deleteForever(file);
      onChange?.();
    }
  };

  const openVersions = async () => {
    const list = await listVersions(file, userId);
    setVersions(list);
    setShowVersions(true);
  };

  const handleReplace = async (e) => {
    const newFile = e.target.files?.[0];
    if (!newFile) return;
    await replaceWithNewVersion(file, newFile, userId);
    onChange?.();
    e.target.value = null;
  };

  const handleRevert = async (version) => {
    await revertVersion(file, version.path);
    onChange?.();
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 shadow hover:border-indigo-500 transition">
      <div className="text-sm text-gray-300 truncate">{file.name}</div>
      <div className="text-xs text-gray-500 mt-1">{(file.size ?? 0) / 1024 >= 1 ? `${(file.size/1024).toFixed(1)} KB` : `${file.size ?? 0} B`}</div>

      <div className="flex gap-2 mt-4">
        <button onClick={handlePreview} className="p-2 bg-gray-800 rounded hover:bg-gray-700" title="Preview">
          <Eye size={18} />
        </button>
        <button onClick={handleDownload} className="p-2 bg-gray-800 rounded hover:bg-gray-700" title="Download">
          <Download size={18} />
        </button>

        {!inTrash ? (
          <>
            <label className="p-2 bg-gray-800 rounded hover:bg-gray-700 cursor-pointer" title="Replace (upload new version)">
              <FilePenLine size={18} />
              <input type="file" className="hidden" onChange={handleReplace} />
            </label>
            <button onClick={openVersions} className="p-2 bg-gray-800 rounded hover:bg-gray-700" title="View versions">
              <History size={18} />
            </button>
            <button onClick={handleMoveToTrash} className="p-2 bg-gray-800 rounded hover:bg-gray-700 text-red-400" title="Move to Trash">
              <Trash2 size={18} />
            </button>
          </>
        ) : (
          <>
            <button onClick={handleRestore} className="p-2 bg-gray-800 rounded hover:bg-gray-700 text-green-400" title="Restore">
              <RotateCw size={18} />
            </button>
            <button onClick={handleDeleteForever} className="p-2 bg-gray-800 rounded hover:bg-gray-700 text-red-500" title="Delete forever">
              <Trash2 size={18} />
            </button>
          </>
        )}
      </div>

      {/* Versions Modal */}
      {showVersions && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-lg p-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-semibold">Versions — {file.name}</h3>
              <button onClick={() => setShowVersions(false)} className="text-gray-400 hover:text-white">✖</button>
            </div>

            {versions.length === 0 ? (
              <p className="text-gray-400">No versions archived yet.</p>
            ) : (
              <ul className="space-y-2 max-h-80 overflow-y-auto">
                {versions.map((v) => (
                  <li key={v.path} className="flex items-center justify-between bg-gray-800 rounded-lg px-3 py-2">
                    <div className="truncate">
                      <div className="text-sm">{v.name}</div>
                      <div className="text-xs text-gray-400">{v.created_at ? new Date(v.created_at).toLocaleString() : ""}</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRevert(v)}
                        className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-sm"
                      >
                        Revert
                      </button>
                      <a
                        className="px-3 py-1 rounded bg-gray-700 hover:bg-gray-600 text-sm"
                        href="#"
                        onClick={async (e) => {
                          e.preventDefault();
                          const url = await getSignedUrl(v.path);
                          window.open(url, "_blank");
                        }}
                      >
                        Open
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
