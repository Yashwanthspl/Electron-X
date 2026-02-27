import { useState } from 'react';
import { Link } from 'react-router-dom';
import quickpasteLogo from '../assets/quickpaste-logo.svg';
import axios from 'axios';
import toast from 'react-hot-toast';
import CopyButton from '../components/CopyButton';
import formatFileSize from '../utils/formatFileSize';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export default function ViewFile() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  const fetchFile = async (slug, pwd) => {
    setError('');
    setLoading(true);
    try {
      const headers = {};
      if (pwd) headers['x-file-password'] = pwd;

      const res = await axios.get(`${API_BASE}/api/file/${slug}`, { headers });
      setFile(res.data);
      setNeedsPassword(false);
      toast.success('File loaded!');
    } catch (err) {
      if (err.response?.status === 401 && err.response?.data?.passwordRequired) {
        setNeedsPassword(true);
        toast('This file is password protected.', { icon: '🔒' });
      } else {
        const msg = err.response?.data?.error || 'Failed to load file.';
        setError(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLookup = () => {
    if (!username.trim()) {
      setError('Please enter a username.');
      return;
    }
    setFile(null);
    setNeedsPassword(false);
    setPassword('');
    fetchFile(username.trim().toLowerCase());
  };

  const handlePasswordSubmit = () => {
    if (!password.trim()) {
      setError('Please enter the password.');
      return;
    }
    fetchFile(username.trim().toLowerCase(), password);
  };

  const handleBack = () => {
    setUsername('');
    setPassword('');
    setNeedsPassword(false);
    setFile(null);
    setError('');
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const headers = {};
      if (password) headers['x-file-password'] = password;

      const slug = username.trim().toLowerCase();
      const res = await axios.get(`${API_BASE}/api/file/download/${slug}`, {
        headers,
        responseType: 'blob',
      });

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

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 pt-16">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1 flex items-center gap-3"><img src={quickpasteLogo} alt="QuickPaste" className="w-8 h-8" />QuickPaste</h1>
            <p className="text-gray-500 text-sm">View a shared file</p>
          </div>
          <Link to="/upload" className="text-sm text-gray-500 hover:text-white transition-colors">
            ← Upload a File
          </Link>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 bg-red-900/30 border border-red-700 text-red-400 rounded-lg px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {/* If no file loaded yet — show lookup form */}
        {!file && (
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 space-y-6">
            {!needsPassword ? (
              <>
                <div>
                  <h2 className="text-xl font-semibold text-white mb-1">Access a File</h2>
                  <p className="text-gray-500 text-sm">Enter the username to download the shared file.</p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Username</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleLookup()}
                    placeholder="Enter the file username"
                    autoFocus
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <button
                  onClick={handleLookup}
                  disabled={loading || !username.trim()}
                  className={`w-full py-3 rounded-xl text-base font-semibold transition-all cursor-pointer ${
                    loading || !username.trim()
                      ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Loading...
                    </span>
                  ) : (
                    'View File'
                  )}
                </button>
              </>
            ) : (
              <>
                <div>
                  <h2 className="text-xl font-semibold text-white mb-1">Password Required</h2>
                  <p className="text-gray-500 text-sm">
                    The file <span className="text-blue-400 font-mono">{username.trim().toLowerCase()}</span> is password protected.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handlePasswordSubmit()}
                    placeholder="Enter the password"
                    autoFocus
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={handleBack}
                    className="flex-1 py-3 rounded-xl text-base font-semibold bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white transition-all cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    onClick={handlePasswordSubmit}
                    disabled={loading || !password.trim()}
                    className={`flex-1 py-3 rounded-xl text-base font-semibold transition-all cursor-pointer ${
                      loading || !password.trim()
                        ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                        : 'bg-blue-600 hover:bg-blue-500 text-white'
                    }`}
                  >
                    {loading ? 'Verifying...' : 'Submit'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* File content display */}
        {file && (
          <div className="space-y-4">
            {/* Meta bar */}
            <div className="flex items-center justify-between bg-gray-900 border border-gray-700 rounded-xl px-5 py-3">
              <div className="flex items-center gap-4">
                <span className="text-blue-400 font-mono font-semibold">{username.trim().toLowerCase()}</span>
                <span className="text-xs text-gray-600">
                  {file.downloadCount} download{file.downloadCount !== 1 ? 's' : ''}
                </span>
              </div>
              <button
                onClick={handleBack}
                className="text-sm text-gray-500 hover:text-white transition-colors cursor-pointer"
              >
                Look up another
              </button>
            </div>

            {/* Burn warning */}
            {file.burnAfterRead && (
              <div className="bg-red-900/30 border border-red-700 text-red-400 rounded-lg px-4 py-3 text-sm flex items-center gap-2">
                <span>🔥</span>
                <span>This is a burn-after-read file. It will be destroyed after the first download.</span>
              </div>
            )}

            {/* File info card */}
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6">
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
              className={`w-full py-4 rounded-xl text-lg font-semibold transition-all cursor-pointer ${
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

            {/* Meta info */}
            <div className="flex flex-wrap gap-4 text-xs text-gray-600">
              <span>Created: {new Date(file.createdAt).toLocaleString()}</span>
              {file.expiresAt && (
                <span>Expires: {new Date(file.expiresAt).toLocaleString()}</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
