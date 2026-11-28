import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FileText, Link2, ShieldCheck } from "lucide-react";
import { ThemeContext } from "../Context/ThemeContext";
import { clearToken, getToken, getUser } from "../lib/auth";
import SEO from "../components/SEO";
import Login from "./auth/login";

export default function ConnectChatGPT() {
  const { isDark } = useContext(ThemeContext);
  const [user, setUser] = useState(getUser);
  const [cancelled, setCancelled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const requestId = new URLSearchParams(location.search).get('request_id') || '';
  const binding = useMemo(() => new URLSearchParams(location.hash.slice(1)).get('binding')
    || sessionStorage.getItem(`civiq-oauth:${requestId}`) || '', [location.hash, requestId]);
  const [consent, setConsent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const apiUrl = import.meta.env.VITE_APP_API_BACKEND_URL || 'https://civiq.onrender.com';

  useEffect(() => {
    if (requestId && /^[A-Za-z0-9_-]{43}$/.test(binding)) {
      sessionStorage.setItem(`civiq-oauth:${requestId}`, binding);
      if (location.hash) navigate(`${location.pathname}${location.search}`, { replace: true });
    }
  }, [requestId, binding, location.hash, location.pathname, location.search, navigate]);

  useEffect(() => {
    setConsent(null);
    setError('');
    if (!user || !requestId || !binding) return;
    const controller = new AbortController();
    setLoading(true);
    fetch(`${apiUrl}/oauth/requests/${encodeURIComponent(requestId)}`, {
      headers: { Authorization: `Bearer ${getToken()}`, 'X-OAuth-Binding': binding },
      signal: controller.signal,
    }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error_description || 'Could not load the connection request.');
      if (!controller.signal.aborted) setConsent({ ...data, requestId });
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [apiUrl, user, requestId, binding]);

  const ready = consent?.requestId === requestId && consent?.user.email === user?.email && !loading && !submitting;

  async function decide(decision) {
    if (!ready) {
      if (decision === 'deny') setCancelled(true);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch(`${apiUrl}/oauth/requests/${encodeURIComponent(requestId)}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}`,
          'X-OAuth-Binding': binding, 'X-CSRF-Token': consent.csrfToken },
        body: JSON.stringify({ decision }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error_description || 'Could not save your decision.');
      const callback = new URL(data.redirectUrl);
      if (callback.protocol !== 'https:' || callback.username || callback.password) throw new Error('Invalid connection callback.');
      sessionStorage.removeItem(`civiq-oauth:${requestId}`);
      window.location.assign(callback.href);
    } catch (failure) {
      setError(failure.message);
      setSubmitting(false);
    }
  }

  // Keep the request query on this route during login. The OAuth backend must
  // validate it later; never redirect to a callback supplied directly by a URL.
  function changeAccount() {
    clearToken();
    setUser(null);
  }

  if (!user && !cancelled) {
    return <Login connecting onAuthenticated={() => setUser(getUser())} />;
  }

  return (
    <main className={`min-h-screen flex items-center justify-center px-4 py-12 ${isDark ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-900"}`}>
      <SEO title="Connect ChatGPT" path="/connect-chatgpt" noIndex description="Review access to your CIVIQ account before connecting ChatGPT." />
      <section aria-labelledby="connect-title" className={`w-full max-w-lg rounded-2xl p-6 sm:p-8 shadow-xl ${isDark ? "bg-gray-800" : "bg-white"}`}>
        <Link to="/" className="text-sm font-bold text-purple-500">CIVIQ</Link>
        <div className="my-6 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
          <Link2 aria-hidden="true" />
        </div>
        <h1 id="connect-title" className="text-3xl font-bold">
          {cancelled ? "Connection cancelled" : "Connect CIVIQ to ChatGPT"}
        </h1>

        {cancelled ? (
          <>
            <p className="mt-4">No access was granted. You can close this page or return to CIVIQ.</p>
            <Link to="/user-home" className="mt-6 inline-block rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white">Return to CIVIQ</Link>
          </>
        ) : (
          <>
            <p className="mt-3 text-sm break-words">Signed in as <strong>{consent?.user.email || user.email || user.name}</strong></p>
            <button type="button" disabled={submitting} onClick={changeAccount} className="mt-2 text-sm text-purple-500 underline">Use another account</button>

            <h2 className="mt-8 text-lg font-semibold">Allow ChatGPT to read your CIVIQ issues?</h2>
            <div className={`mt-4 flex gap-3 rounded-xl p-4 ${isDark ? "bg-gray-700" : "bg-gray-50"}`}>
              <FileText className="mt-1 shrink-0 text-purple-500" aria-hidden="true" />
              <div>
                <p className="font-semibold">Read your submitted issues</p>
                <p className="mt-1 text-sm">View report titles, descriptions, categories, addresses, creation dates, and current status.</p>
              </div>
            </div>
            <p className="mt-4 flex gap-2 text-sm"><ShieldCheck className="shrink-0" size={18} aria-hidden="true" />This connection requests permission to read reports only.</p>

            <p id="connection-status" role="status" className={`mt-6 rounded-xl border p-4 text-sm ${isDark ? "border-amber-700 bg-amber-950 text-amber-100" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
              {error || (submitting ? 'Returning to ChatGPT…' : loading ? 'Checking your connection request…' : ready
                ? `Review the permission above. Choose Allow access to continue to ${consent.clientName}.`
                : 'This connection link is missing or invalid. Start a new connection from ChatGPT.')}
            </p>
            <div className="mt-6 flex gap-3">
              <button type="button" disabled={submitting} onClick={() => decide('deny')} className="flex-1 rounded-xl border border-gray-400 px-4 py-3 font-semibold">Cancel</button>
              <button type="button" disabled={!ready} onClick={() => decide('allow')} aria-describedby="connection-status" className="flex-1 rounded-xl bg-purple-600 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">Allow access</button>
            </div>
            <p className="mt-4 text-xs opacity-70">You can cancel before granting permission.</p>
          </>
        )}
      </section>
    </main>
  );
}
