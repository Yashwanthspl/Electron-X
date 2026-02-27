import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import quickpasteLogo from '../assets/quickpaste-logo.svg';
import axios from 'axios';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js';
import 'highlight.js/styles/github-dark.css';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CopyButton from '../components/CopyButton';
import CountdownTimer from '../components/CountdownTimer';
import { isEncrypted, decryptContent, importKey, getKeyFromHash } from '../utils/encryption';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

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
  const [decryptedContent, setDecryptedContent] = useState(null);
  const [encryptionError, setEncryptionError] = useState(false);
  const [detectedLanguage, setDetectedLanguage] = useState(null);
  const [showMarkdown, setShowMarkdown] = useState(false);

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

  // Handle E2E decryption
  useEffect(() => {
    if (!paste?.content) return;
    if (!isEncrypted(paste.content)) {
      setDecryptedContent(null);
      return;
    }

    const keyStr = getKeyFromHash();
    if (!keyStr) {
      setEncryptionError(true);
      return;
    }

    (async () => {
      try {
        const key = await importKey(keyStr);
        const plaintext = await decryptContent(paste.content, key);
        setDecryptedContent(plaintext);
        setEncryptionError(false);
      } catch {
        setEncryptionError(true);
      }
    })();
  }, [paste]);

  // Apply syntax highlighting with auto-detection after paste loads
  useEffect(() => {
    const displayContent = decryptedContent ?? paste?.content;
    if (!displayContent || !codeRef.current || showMarkdown) return;
    if (isEncrypted(displayContent)) return; // don't highlight encrypted blob

    const lang = paste?.language || 'plaintext';
    if (lang === 'plaintext' || lang === '' || lang === 'auto') {
      // Auto-detect syntax
      try {
        const result = hljs.highlightAuto(displayContent);
        if (result.language && result.relevance > 5) {
          setDetectedLanguage(result.language);
          codeRef.current.innerHTML = result.value;
          return;
        }
      } catch {
        // fallback to plain highlight
      }
    }
    // Standard highlight
    codeRef.current.removeAttribute('data-highlighted');
    hljs.highlightElement(codeRef.current);
  }, [paste, decryptedContent, showMarkdown]);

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

  // Get the content to display
  const contentIsEncrypted = paste && isEncrypted(paste.content);
  const displayContent = contentIsEncrypted ? decryptedContent : paste?.content;

  // Paste display
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 pt-16">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1 flex items-center gap-3"><img src={quickpasteLogo} alt="QuickPaste" className="w-8 h-8" />QuickPaste</h1>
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

        {/* Encryption badge */}
        {contentIsEncrypted && !encryptionError && decryptedContent && (
          <div className="mb-4 bg-green-900/20 border border-green-700 text-green-400 rounded-lg px-4 py-3 text-sm flex items-center gap-2">
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <span>This paste was end-to-end encrypted. Decrypted successfully in your browser.</span>
          </div>
        )}

        {/* Encryption key missing */}
        {contentIsEncrypted && encryptionError && (
          <div className="mb-4 bg-yellow-900/20 border border-yellow-700 text-yellow-400 rounded-lg px-4 py-3 text-sm flex items-center gap-2">
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <span>This paste is encrypted. The decryption key is missing from the URL. Ask the sender for the full share link.</span>
          </div>
        )}

        {/* Countdown Timer */}
        {paste.expiresAt && (
          <div className="mb-4 bg-gray-900 border border-gray-700 rounded-xl px-5 py-3">
            <CountdownTimer expiresAt={paste.expiresAt} />
          </div>
        )}

        {/* Metadata bar */}
        <div className="bg-gray-900 border border-gray-700 rounded-xl px-5 py-3 mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <span className="text-gray-400">
            <span className="text-gray-600">Language:</span>{' '}
            <span className="text-blue-400">
              {detectedLanguage
                ? `${detectedLanguage} (auto-detected)`
                : paste.language || 'plaintext'}
            </span>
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
          {contentIsEncrypted && (
            <span className="text-green-400 flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              E2E Encrypted
            </span>
          )}
        </div>

        {/* Content block */}
        {contentIsEncrypted && encryptionError ? (
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-8 text-center">
            <span className="text-5xl block mb-4">🔐</span>
            <h2 className="text-xl font-bold text-white mb-2">Encrypted Content</h2>
            <p className="text-gray-500 mb-4">This paste is encrypted and cannot be displayed without the decryption key.</p>
            <p className="text-gray-600 text-sm">The key should be included in the share URL after the # symbol.</p>
          </div>
        ) : (
          <div className="relative">
            {/* Markdown toggle */}
            {displayContent && (
              <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
                <button onClick={() => setShowMarkdown(!showMarkdown)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    showMarkdown ? 'bg-purple-600 text-white' : 'bg-gray-800 border border-gray-600 text-gray-400 hover:text-white hover:border-gray-500'
                  }`}
                >
                  {showMarkdown ? 'Code' : 'Rendered'}
                </button>
                {!showMarkdown && (
                  <Link
                    to={`/raw/${paste.slug}`}
                    className="px-3 py-1.5 bg-gray-800 border border-gray-600 rounded-lg text-xs text-gray-400 hover:text-white hover:border-gray-500 transition-colors"
                  >
                    Raw
                  </Link>
                )}
                <CopyButton text={displayContent} />
              </div>
            )}

            {showMarkdown ? (
              <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 pt-12 overflow-auto prose prose-invert prose-sm max-w-none min-h-[200px]">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{displayContent || ''}</ReactMarkdown>
              </div>
            ) : (
              <pre className="bg-gray-900 border border-gray-700 rounded-xl p-4 pt-12 overflow-x-auto">
                <code
                  ref={codeRef}
                  className={`language-${detectedLanguage || paste.language || 'plaintext'} !bg-transparent`}
                >
                  {DOMPurify.sanitize(displayContent || '')}
                </code>
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
