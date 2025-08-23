// src/components/Sidebar.jsx
import { Link, useLocation } from "react-router-dom";
import { FiHome, FiFolder, FiTrash2, FiUpload } from "react-icons/fi";

const Item = ({ to, icon: Icon, label, active }) => (
  <Link
    to={to}
    className={`flex items-center gap-3 px-4 py-2 rounded-lg transition
    ${active ? "bg-gray-800 text-white" : "text-gray-300 hover:bg-gray-800 hover:text-white"}`}
  >
    <Icon className="text-xl" />
    <span className="text-sm">{label}</span>
  </Link>
);

export default function Sidebar() {
  const { pathname } = useLocation();

  return (
    <aside className="w-64 bg-gray-900 border-r border-gray-800 p-4 flex flex-col">
      <div className="px-2 py-3 text-xl font-semibold text-blue-400">CloudDrive</div>

      <nav className="mt-2 space-y-1">
        <Item to="/" icon={FiHome} label="Home" active={pathname === "/"} />
        <Item to="/all" icon={FiFolder} label="All Files" active={pathname === "/all"} />
        <Item to="/trash" icon={FiTrash2} label="Trash" active={pathname === "/trash"} />
        <Item to="/upload" icon={FiUpload} label="New / Upload" active={pathname === "/upload"} />
      </nav>
    </aside>
  );
}
