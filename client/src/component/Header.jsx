// src/components/Header.jsx
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiSearch } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";

export default function Header({ onSearch }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const displayName =
    user?.user_metadata?.name ||
    user?.email ||
    (user?.id ? `User ${user.id.slice(0, 6)}` : "");

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="bg-gray-900 text-white flex justify-between items-center px-6 py-3 border-b border-gray-800">
      {/* Search */}
      <div className="flex-1 max-w-xl">
        <div className="relative">
          <FiSearch className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search files…"
            onChange={(e) => onSearch?.(e.target.value)}
            className="w-full bg-gray-800 pl-10 pr-4 py-2 rounded-lg text-sm placeholder-gray-400 outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Auth controls */}
      <div className="flex items-center gap-3">
        {user ? (
          <>
            <div className="hidden md:block text-sm text-gray-300">{displayName}</div>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-sm"
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg text-sm bg-blue-600 hover:bg-blue-700"
            >
              Login
            </Link>
            <Link
              to="/signup"
              className="px-4 py-2 rounded-lg text-sm bg-gray-800 hover:bg-gray-700 border border-gray-700"
            >
              Sign Up
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
