import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js';
import 'highlight.js/styles/github-dark.css';
import CopyButton from '../components/CopyButton';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export default function ViewPastePage() {
  const { slug } = useParams();
  const codeRef = useRef(null);

  const [paste, setPaste] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);      // { type: 'not-found' | 'burned' | 'expired' | 'server', message }
  const [needsPassword, setNeedsPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState('');

  const fetchPaste = async (pwd) => {
    try {
      const headers = {};
      if (pwd) headers['x-paste-password'] = pwd;

      const res = await axios.get(`${API_BASE}/api/paste/${slug}`, { headers });
      setPaste(res.data);
      setNeedsPassword(false);
      setError(null);
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data;

      if (status === 401 && data?.passwordRequired) {
        setNeedsPassword(true);
        if (pwd) setPwError('Incorrect password.');
      } else if (status === 403) {
        setPwError(data?.error || 'Incorrect password.');
      } else if (status === 404) {
        setError({ type: 'not-found', message: data?.error || 'Paste not found.' });
      } else if (status === 410) {
        const msg = data?.error || '';
        if (msg.toLowerCase().includes('burned')) {
          setError({ type: 'burned', message: msg });
        } else {
          setError({ type: 'expired', message: msg });
        }
      } else {
        setError({ type: 'server', message: data?.error || 'Failed to load paste.' });
      }
    } finally {
      setLoading(false);
      setPwLoading(false);
    }
  };

  useEffect(() => {
    fetchPaste();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // Apply syntax highlighting after paste loads
  useEffect(() => {
    if (paste?.content && codeRef.current) {
      hljs.highlightElement(codeRef.current);
    }
  }, [paste]);

  const handlePasswordSubmit = () => {
    if (!password.trim()) {
      setPwError('Please enter the password.');
      return;
    }
    setPwError('');
    setPwLoading(true);
    fetchPaste(password);
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100 pt-16 flex items-center justify-center">
        <div className="flex items-center gap-3">
          <svg className="animate-spin h-6 w-6 text-blue-500" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span className="text-gray-400">Loading paste...</span>
        </div>
      </div>
    );
  }

  // Error states
  if (error) {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100 pt-16 flex items-center justify-center">
        <div className="text-center max-w-md px-4">
          {error.type === 'not-found' && (
            <>
              <span className="text-6xl block mb-4">🔍</span>
              <h1 className="text-2xl font-bold text-white mb-2">Paste Not Found</h1>
              <p className="text-gray-500 mb-6">This paste doesn't exist or may have been deleted.</p>
            </>
          )}
          {error.type === 'burned' && (
            <>
              <span className="text-6xl block mb-4">🔥</span>
              <h1 className="text-2xl font-bold text-white mb-2">This Paste Has Been Destroyed</h1>
              <p className="text-gray-500 mb-6">This was a burn-after-read paste. It has been permanently deleted after being viewed.</p>
            </>
          )}
          {error.type === 'expired' && (
            <>
              <span className="text-6xl block mb-4">⏰</span>
              <h1 className="text-2xl font-bold text-white mb-2">This Link Has Expired</h1>
              <p className="text-gray-500 mb-6">This paste has passed its expiry time and is no longer available.</p>
            </>
          )}
          {error.type === 'server' && (
            <>
              <span className="text-6xl block mb-4">⚠️</span>
              <h1 className="text-2xl font-bold text-white mb-2">Something Went Wrong</h1>
              <p className="text-gray-500 mb-6">{error.message}</p>
            </>
          )}
          <Link
            to="/"
            className="inline-block px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium transition-colors"
          >
            Go Home
          </Link>
        </div>
      </div>
    );
  }

  // Password prompt
  if (needsPassword) {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100 pt-16 flex items-center justify-center">
        <div className="w-full max-w-sm px-4">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 space-y-5">
            <div className="text-center">
              <span className="text-4xl block mb-3">🔒</span>
              <h2 className="text-xl font-semibold text-white mb-1">Password Required</h2>
              <p className="text-gray-500 text-sm">This paste is protected. Enter the password to view it.</p>
            </div>

            {pwError && (
              <div className="bg-red-900/30 border border-red-700 text-red-400 rounded-lg px-4 py-2.5 text-sm">
                {pwError}
              </div>
            )}

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handlePasswordSubmit()}
              placeholder="Enter password"
              autoFocus
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />

            <button
              onClick={handlePasswordSubmit}
              disabled={pwLoading || !password.trim()}
              className={`w-full py-3 rounded-xl text-base font-semibold transition-all cursor-pointer ${
                pwLoading || !password.trim()
                  ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              {pwLoading ? 'Verifying...' : 'Unlock'}
            </button>

            <Link
              to="/"
              className="block text-center text-sm text-gray-500 hover:text-white transition-colors"
            >
              ← Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Paste display
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 pt-16">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1">NoLogin</h1>
            <p className="text-gray-500 text-sm">Viewing paste</p>
          </div>
          <Link
            to="/"
            className="text-sm text-gray-500 hover:text-white transition-colors"
          >
            ← Create New
          </Link>
        </div>

        {/* Burn-after-read warning */}
        {paste.burned && (
          <div className="mb-4 bg-red-900/20 border border-red-700 text-red-400 rounded-lg px-4 py-3 text-sm flex items-center gap-2">
            <span>🔥</span>
            <span>This was a burn-after-read paste. It has now been destroyed and cannot be viewed again.</span>
          </div>
        )}

        {/* Metadata bar */}
        <div className="bg-gray-900 border border-gray-700 rounded-xl px-5 py-3 mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <span className="text-gray-400">
            <span className="text-gray-600">Language:</span>{' '}
            <span className="text-blue-400">{paste.language || 'plaintext'}</span>
          </span>
          <span className="text-gray-400">
            <span className="text-gray-600">Created:</span>{' '}
            {new Date(paste.createdAt).toLocaleString()}
          </span>
          {paste.expiresAt && (
            <span className="text-gray-400">
              <span className="text-gray-600">Expires:</span>{' '}
              {new Date(paste.expiresAt).toLocaleString()}
            </span>
          )}
          <span className="text-gray-400">
            <span className="text-gray-600">Views:</span>{' '}
            {paste.viewCount}
          </span>
        </div>

        {/* Content block */}
        <div className="relative">
          <pre className="bg-gray-900 border border-gray-700 rounded-xl p-4 overflow-x-auto">
            <code
              ref={codeRef}
              className={`language-${paste.language || 'plaintext'} !bg-transparent`}
            >
              {DOMPurify.sanitize(paste.content || '')}
            </code>
          </pre>
          {paste.content && (
            <div className="absolute top-3 right-3 flex items-center gap-2">
              <Link
                to={`/raw/${paste.slug}`}
                className="px-3 py-1.5 bg-gray-800 border border-gray-600 rounded-lg text-xs text-gray-400 hover:text-white hover:border-gray-500 transition-colors"
              >
                Raw
              </Link>
              <CopyButton text={paste.content} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
