import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { ThemeContext } from "../../Context/ThemeContext";
import toast from "react-hot-toast";
import CircularProgress from '@mui/material/CircularProgress';
import SEO from "../../components/SEO";
import { clearToken } from "../../lib/auth";

export default function Login({ onAuthenticated, connecting = false }) {
  const [loading,setLoading]=useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  const navigate = useNavigate();
  const { isDark, toggleTheme } = useContext(ThemeContext);

  useEffect(() => {
    // If token exists, redirect (optional)
    // if (localStorage.getItem("token") || sessionStorage.getItem("token")) {
    //   navigate("/report-issues");
    // }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email) return toast.error("Email is required");
    if (!password) return toast.error("Password is required");

    try {
      setLoading(true);
      const response = await fetch(`${import.meta.env.VITE_APP_API_BACKEND_URL || "https://civiq.onrender.com"}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok && data.status === "ok" && data.token) {
        clearToken();
        if(rememberMe){
          localStorage.setItem("token", data.token);
        }
        else{
          sessionStorage.setItem("token", data.token);
        }
        toast.success("Login successful!");
        if (onAuthenticated) onAuthenticated();
        else navigate("/user-home");
      } else {
        toast.error(data.error);
      }
    } catch (err) {
      toast.error("Network error. Try again later.");
    }
    setLoading(false);
  };

  return (
    <div
      className={`min-h-screen flex items-center justify-center transition-colors duration-500 ${
        isDark ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-900"
      }`}
    >
      <SEO
      title={connecting ? "Connect ChatGPT" : "Citizen Login"}
        description="Log into your CiviQ citizen account to submit issues, track grievance status, and communicate with municipal departments."
        path={connecting ? "/connect-chatgpt" : "/login"}
        noIndex={connecting}
      />
      <div
        className={`relative w-96 p-8 rounded-2xl shadow-xl overflow-hidden transition-all duration-500 ${
          isDark ? "bg-gray-800" : "bg-white"
        }`}
      >
        {/* Top-right gradient circle */}
        <div
          className={`absolute -top-16 -right-16 w-40 h-40 rounded-full opacity-30 ${
            isDark
              ? "bg-gradient-to-tr from-purple-400 to-blue-400"
              : "bg-gradient-to-tr from-purple-500 to-blue-500"
          }`}
        ></div>

        {/* Bottom-left gradient circle */}
        <div
          className={`absolute -bottom-16 -left-16 w-40 h-40 rounded-full opacity-30 ${
            isDark
              ? "bg-gradient-to-tr from-purple-400 to-blue-400"
              : "bg-gradient-to-tr from-purple-500 to-blue-500"
          }`}
        ></div>

        <h2
          className={`text-4xl font-bold text-center mb-8 ${
            isDark ? "text-white" : "text-gray-800"
          }`}
        >
          {connecting ? "Connect ChatGPT" : "Sign In"}
        </h2>

        {connecting && (
          <p className="relative z-10 mb-6 text-center text-sm">
            Sign in to your CIVIQ account to review the connection permissions.
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
          <div>
            <label
              htmlFor="login-email"
              className={`block mb-2 font-medium ${
                isDark ? "text-gray-300" : "text-gray-700"
              }`}
            >
              Email
            </label>
            <input
              type="email"
              id="login-email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={`w-full px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition ${
                isDark
                  ? "bg-gray-700 border border-gray-600 text-white placeholder-gray-400"
                  : "bg-white border border-gray-300 text-gray-900"
              }`}
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className={`block mb-2 font-medium ${
                isDark ? "text-gray-300" : "text-gray-700"
              }`}
            >
              Password
            </label>
            <input
              type="password"
              id="login-password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="********"
              className={`w-full px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition ${
                isDark
                  ? "bg-gray-700 border border-gray-600 text-white placeholder-gray-400"
                  : "bg-white border border-gray-300 text-gray-900"
              }`}
            />
          </div>
<div className="flex items-center gap-2">
  <input
    type="checkbox"
    id="rememberMe"
    checked={rememberMe}
    onChange={(e) => setRememberMe(e.target.checked)}
    className="w-4 h-4 rounded border-gray-300 focus:ring-purple-500"
  />
  <label htmlFor="rememberMe" className={`${isDark ? "text-gray-300" : "text-gray-700"} text-sm`}>
    Remember Me
  </label>
</div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl font-semibold text-lg shadow-md hover:scale-105 transform transition"
          >
          {loading ?      <CircularProgress size={18} color="success" />
:"SignIn"}
          </button>
        </form>

        {connecting && (
          <button type="button" onClick={() => navigate("/")} className="relative z-10 mt-4 w-full py-2 text-sm underline">
            Cancel and return to CIVIQ
          </button>
        )}

        <div className="mt-6 text-center text-base">
          <p
            className={`${
              isDark ? "text-white" : "text-gray-500"
            } transition`}
          >
            Don't have an account?{" "}
            <span
              onClick={() => navigate("/signup")}
              className="text-purple-500 font-semibold cursor-pointer hover:underline"
            >
              Register
            </span>
          </p>
        </div>

        {/* 🔘 Dark Mode Toggle */}
        <button
          onClick={toggleTheme}
          className="absolute top-3 right-3 text-xl text-gray-500 hover:text-purple-500 transition"
        >
          {isDark ? "🌙" : "☀️"}
        </button>
      </div>
    </div>
  );
}
