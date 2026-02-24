import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { QRCodeCanvas } from 'qrcode.react';
import CopyButton from '../components/CopyButton';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const LANGUAGES = [
  'Plain Text', 'JavaScript', 'Python', 'HTML', 'CSS', 'TypeScript',
  'JSON', 'Bash', 'SQL', 'Markdown', 'C++', 'Java', 'PHP', 'Ruby', 'Go', 'Rust',
];

const EXPIRY_OPTIONS = [
  { label: '1 Hour', value: '1h' },
  { label: '1 Day', value: '1d' },
  { label: '7 Days', value: '7d' },
  { label: '30 Days', value: '30d' },
  { label: 'Never', value: 'never' },
];

export default function HomePage() {
  // Step 1: username setup
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [expiry, setExpiry] = useState('1d');
  const [burnAfterRead, setBurnAfterRead] = useState(false);

  // Step 2: text editor
  const [editorOpen, setEditorOpen] = useState(false);
  const [activeSlug, setActiveSlug] = useState('');
  const [content, setContent] = useState('');
  const [language, setLanguage] = useState('plaintext');
  const [saved, setSaved] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 1: Create paste with username
  const handleCreatePaste = async () => {
    setError('');

    if (!username.trim()) {
      setError('Username is required.');
      return;
    }

    if (!/^[a-zA-Z0-9_-]{3,30}$/.test(username.trim())) {
      setError('Username must be 3-30 characters (letters, numbers, hyphens, underscores only).');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API_BASE}/api/paste`, {
        username: username.trim(),
        password: password || undefined,
        expiry,
        burnAfterRead,
      });

      setActiveSlug(username.trim().toLowerCase());
      setEditorOpen(true);
      toast.success('Username reserved! Write your content below.');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to create paste.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Save content
  const handleSaveContent = async () => {
    setError('');

    if (!content.trim()) {
      setError('Content cannot be empty.');
      return;
    }

    if (content.length > 500000) {
      setError('Content exceeds maximum length of 500,000 characters.');
      return;
    }

    setLoading(true);
    try {
      await axios.put(`${API_BASE}/api/paste/${activeSlug}`, {
        content,
        language,
      });

      setSaved(true);
      toast.success('Content saved successfully!');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to save content.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Reset everything to start fresh
  const handleNewPaste = () => {
    setUsername('');
    setPassword('');
    setExpiry('1d');
    setBurnAfterRead(false);
    setEditorOpen(false);
    setActiveSlug('');
    setContent('');
    setLanguage('plaintext');
    setSaved(false);
    setError('');
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 pt-16">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-1">NoLogin</h1>
          <p className="text-gray-500 text-sm">Anonymous text & file sharing — no account needed.</p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 bg-red-900/30 border border-red-700 text-red-400 rounded-lg px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {/* ===== STEP 1: Username Setup ===== */}
        {!editorOpen && (
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-white mb-1">Create a Paste</h2>
              <p className="text-gray-500 text-sm">Choose a username to share your text. Others will access it using this name.</p>
            </div>

            {/* Username */}
            <div className="space-y-2">
              <label className="text-sm text-gray-400">Username <span className="text-red-400">*</span></label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. my-code-snippet"
                maxLength={30}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-600">3-30 chars: letters, numbers, hyphens, underscores</p>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label className="text-sm text-gray-400">Password <span className="text-gray-600">(optional)</span></label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Set a password to protect your paste"
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Expiry */}
            <div className="space-y-2">
              <label className="text-sm text-gray-400">Expiry</label>
              <div className="flex flex-wrap gap-2">
                {EXPIRY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setExpiry(opt.value)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                      expiry === opt.value
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Burn After Read */}
            <div className="flex items-center gap-3">
              <label className="text-sm text-gray-400 shrink-0">Burn After Read</label>
              <button
                onClick={() => setBurnAfterRead(!burnAfterRead)}
                className={`relative w-11 h-6 rounded-full transition-colors duration-200 cursor-pointer ${
                  burnAfterRead ? 'bg-red-500' : 'bg-gray-700'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform duration-200 ${
                    burnAfterRead ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
              {burnAfterRead && (
                <span className="text-xs text-red-400">Content will be destroyed after first view</span>
              )}
            </div>

            {/* Submit */}
            <button
              onClick={handleCreatePaste}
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
                  Creating...
                </span>
              ) : (
                'Continue to Editor'
              )}
            </button>

            {/* Divider — Access existing paste */}
            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-700" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-gray-900 px-4 text-gray-500">or access an existing paste</span>
              </div>
            </div>

            {/* Link to view page */}
            <Link
              to="/view"
              className="block w-full text-center py-3 rounded-xl text-base font-semibold bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white transition-all"
            >
              View a Paste by Username
            </Link>
          </div>
        )}

        {/* ===== STEP 2: Text Editor ===== */}
        {editorOpen && (
          <div className="space-y-4">
            {/* Active username badge */}
            <div className="flex items-center justify-between bg-gray-900 border border-gray-700 rounded-xl px-5 py-3">
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-500">Editing as:</span>
                <span className="text-blue-400 font-mono font-semibold">{activeSlug}</span>
              </div>
              <button
                onClick={handleNewPaste}
                className="text-sm text-gray-500 hover:text-white transition-colors cursor-pointer"
              >
                New Paste
              </button>
            </div>

            {/* Text Area */}
            <textarea
              value={content}
              onChange={(e) => { setContent(e.target.value); setSaved(false); }}
              placeholder="Paste your text, code, or notes here..."
              autoFocus
              className="w-full min-h-[400px] bg-gray-900 border border-gray-700 rounded-xl p-4 text-gray-100 font-mono text-sm resize-y focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-gray-600"
            />

            {/* Character count + language */}
            <div className="flex items-center justify-between">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang.toLowerCase().replace(/\+\+/, 'pp').replace(/\s+/g, '')}>
                    {lang}
                  </option>
                ))}
              </select>
              <span className={`text-xs ${content.length > 500000 ? 'text-red-400' : 'text-gray-600'}`}>
                {content.length.toLocaleString()} / 500,000
              </span>
            </div>

            {/* Save Button */}
            <button
              onClick={handleSaveContent}
              disabled={loading || !content.trim()}
              className={`w-full py-3 rounded-xl text-base font-semibold transition-all cursor-pointer ${
                loading || !content.trim()
                  ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                  : saved
                    ? 'bg-green-600 hover:bg-green-500 text-white'
                    : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Saving...
                </span>
              ) : saved ? (
                'Saved ✓'
              ) : (
                'Save Content'
              )}
            </button>

            {/* Share URL */}
            {saved && (
              <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
                <p className="text-sm text-gray-400 mb-2">Others can access your paste using this username:</p>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={activeSlug}
                    readOnly
                    className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-blue-400 font-mono focus:outline-none"
                  />
                  <CopyButton text={activeSlug} />
                </div>
                <p className="mt-3 text-xs text-gray-600">
                  Tell them to visit this site and enter <span className="text-blue-400 font-mono">{activeSlug}</span> to view your content.
                </p>
                {burnAfterRead && (
                  <p className="mt-2 text-xs text-red-400">
                    Warning: This is a burn-after-read paste. It will be destroyed after the first view.
                  </p>
                )}

                {/* QR Code */}
                <div className="mt-4 pt-4 border-t border-gray-700 flex flex-col items-center gap-3">
                  <p className="text-xs text-gray-500">Scan to share</p>
                  <QRCodeCanvas
                    id="paste-qr"
                    value={`${window.location.origin}${import.meta.env.BASE_URL}p/${activeSlug}`}
                    size={160}
                    bgColor="#111827"
                    fgColor="#e5e7eb"
                    level="M"
                  />
                  <button
                    onClick={() => {
                      const canvas = document.getElementById('paste-qr');
                      const url = canvas.toDataURL('image/png');
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${activeSlug}-qr.png`;
                      a.click();
                    }}
                    className="text-xs text-blue-400 hover:text-blue-300 transition-colors cursor-pointer"
                  >
                    Download QR
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
