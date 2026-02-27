import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import quickpasteLogo from '../assets/quickpaste-logo.svg';
import axios from 'axios';
import toast from 'react-hot-toast';
import CopyButton from '../components/CopyButton';
import CountdownTimer from '../components/CountdownTimer';
import formatFileSize from '../utils/formatFileSize';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export default function ViewFilePage() {
  const { slug } = useParams();

  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Initial fetch
  useEffect(() => {
    const fetchFile = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/file/${slug}`);
        setFile(res.data);
      } catch (err) {
        const status = err.response?.status;
        const data = err.response?.data;

        if (status === 401 && data?.passwordRequired) {
          setNeedsPassword(true);
        } else if (status === 404) {
          setError({ type: 'not-found', message: data?.error || 'File not found.' });
        } else if (status === 410) {
          const msg = data?.error || '';
          if (msg.toLowerCase().includes('burned')) {
            setError({ type: 'burned', message: msg });
          } else {
            setError({ type: 'expired', message: msg });
          }
        } else {
          setError({ type: 'server', message: data?.error || 'Failed to load file.' });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchFile();
  }, [slug]);

  // Password submit
  const handlePasswordSubmit = async () => {
    if (!password.trim()) return;
    setPwError('');
    setPwLoading(true);

    try {
      const res = await axios.get(`${API_BASE}/api/file/${slug}`, {
        headers: { 'x-file-password': password },
      });
      setFile(res.data);
      setNeedsPassword(false);
      toast.success('File unlocked!');
    } catch (err) {
      if (err.response?.status === 401) {
        setPwError('Incorrect password. Try again.');
      } else {
        setPwError(err.response?.data?.error || 'Failed to load file.');
      }
    } finally {
      setPwLoading(false);
    }
  };

  // Download handler — streams via backend with password header
  const handleDownload = async () => {
    setDownloading(true);
    try {
      const headers = {};
      if (password) headers['x-file-password'] = password;

      const res = await axios.get(`${API_BASE}/api/file/download/${slug}`, {
        headers,
        responseType: 'blob',
      });

      // Create a download link with the original filename
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file?.originalName || 'download';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Download started!');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to download file.';
      toast.error(msg);
    } finally {
      setDownloading(false);
    }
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
          <span className="text-gray-400">Loading file...</span>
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
              <h1 className="text-2xl font-bold text-white mb-2">File Not Found</h1>
              <p className="text-gray-500 mb-6">This file doesn't exist or may have been deleted.</p>
            </>
          )}
          {error.type === 'burned' && (
            <>
              <span className="text-6xl block mb-4">🔥</span>
              <h1 className="text-2xl font-bold text-white mb-2">This File Has Been Destroyed</h1>
              <p className="text-gray-500 mb-6">This was a burn-after-read file. It has been permanently deleted after being downloaded.</p>
            </>
          )}
          {error.type === 'expired' && (
            <>
              <span className="text-6xl block mb-4">⏰</span>
              <h1 className="text-2xl font-bold text-white mb-2">This Link Has Expired</h1>
              <p className="text-gray-500 mb-6">This file has passed its expiry time and is no longer available.</p>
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
              <p className="text-gray-500 text-sm">This file is protected. Enter the password to access it.</p>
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

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 pt-16">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1 flex items-center gap-3"><img src={quickpasteLogo} alt="QuickPaste" className="w-8 h-8" />QuickPaste</h1>
            <p className="text-gray-500 text-sm">Shared file</p>
          </div>
          <Link
            to="/upload"
            className="text-sm text-gray-500 hover:text-white transition-colors"
          >
            ← Upload a File
          </Link>
        </div>

        {/* Burn-after-read warning */}
        {file.burnAfterRead && (
          <div className="mb-4 bg-red-900/20 border border-red-700 text-red-400 rounded-lg px-4 py-3 text-sm flex items-center gap-2">
            <span>🔥</span>
            <span>This is a burn-after-read file. It will be destroyed after the first download.</span>
          </div>
        )}

        {/* Countdown Timer */}
        {file.expiresAt && (
          <div className="mb-4 bg-gray-900 border border-gray-700 rounded-xl px-5 py-3">
            <CountdownTimer expiresAt={file.expiresAt} />
          </div>
        )}

        {/* File info card */}
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 mb-6">
          <h2 className="text-2xl font-bold text-white mb-4 break-all">{file.originalName}</h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-gray-600 block">File Size</span>
              <span className="text-gray-200">{formatFileSize(file.fileSize)}</span>
            </div>
            <div>
              <span className="text-gray-600 block">File Type</span>
              <span className="text-gray-200">{file.mimeType}</span>
            </div>
            <div>
              <span className="text-gray-600 block">Downloads</span>
              <span className="text-gray-200">{file.downloadCount}</span>
            </div>
            <div>
              <span className="text-gray-600 block">Created</span>
              <span className="text-gray-200">{new Date(file.createdAt).toLocaleString()}</span>
            </div>
            {file.expiresAt && (
              <div>
                <span className="text-gray-600 block">Expires</span>
                <span className="text-gray-200">{new Date(file.expiresAt).toLocaleString()}</span>
              </div>
            )}
          </div>
        </div>

        {/* Download button */}
        <button
          onClick={handleDownload}
          disabled={downloading}
          className={`block w-full text-center py-4 rounded-xl text-lg font-semibold transition-all cursor-pointer ${
            downloading
              ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-500 text-white'
          }`}
        >
          {downloading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Downloading...
            </span>
          ) : (
            'Download File'
          )}
        </button>

        {/* Share username */}
        <div className="mt-6 bg-gray-900 border border-gray-700 rounded-xl p-5">
          <p className="text-sm text-gray-400 mb-2">Share this username:</p>
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={slug}
              readOnly
              className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-blue-400 font-mono focus:outline-none"
            />
            <CopyButton text={slug} />
          </div>
        </div>
      </div>
    </div>
  );
}
