import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import quickpasteLogo from '../assets/quickpaste-logo.svg';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { QRCodeCanvas } from 'qrcode.react';
import CopyButton from '../components/CopyButton';
import formatFileSize from '../utils/formatFileSize';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

const BLOCKED_EXTENSIONS = ['.exe', '.bat', '.sh', '.cmd', '.msi', '.ps1', '.php'];

const EXPIRY_OPTIONS = [
  { label: '1 Hour', value: '1h' },
  { label: '1 Day', value: '1d' },
  { label: '7 Days', value: '7d' },
  { label: '30 Days', value: '30d' },
  { label: 'Never', value: 'never' },
];

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

/** Return a simple icon character based on file extension / mime type */
function getFileIcon(name, mime) {
  const ext = name.split('.').pop()?.toLowerCase();
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) return '🖼️';
  if (['mp4', 'mov', 'avi', 'webm', 'mkv'].includes(ext)) return '🎬';
  if (['mp3', 'wav', 'ogg', 'flac', 'aac'].includes(ext)) return '🎵';
  if (['pdf'].includes(ext)) return '📄';
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return '📦';
  if (['doc', 'docx', 'odt', 'rtf'].includes(ext)) return '📝';
  if (['xls', 'xlsx', 'csv'].includes(ext)) return '📊';
  if (['ppt', 'pptx'].includes(ext)) return '📽️';
  if (['js', 'ts', 'py', 'java', 'cpp', 'c', 'rs', 'go', 'rb', 'html', 'css', 'json', 'xml'].includes(ext)) return '💻';
  if (mime?.startsWith('text/')) return '📃';
  return '📎';
}

export default function UploadPage() {
  // Step 1: username setup
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [expiry, setExpiry] = useState('1d');
  const [burnAfterRead, setBurnAfterRead] = useState(false);

  // Step 2: file upload
  const [uploaderOpen, setUploaderOpen] = useState(false);
  const [activeSlug, setActiveSlug] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploaded, setUploaded] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 1: Create file entry with username
  const handleCreateEntry = async () => {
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
      await axios.post(`${API_BASE}/api/file`, {
        username: username.trim(),
        password: password || undefined,
        expiry,
        burnAfterRead,
      });

      setActiveSlug(username.trim().toLowerCase());
      setUploaderOpen(true);
      toast.success('Username reserved! Upload your file below.');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to reserve username.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    setError('');

    if (rejectedFiles.length > 0) {
      const rejection = rejectedFiles[0];
      if (rejection.errors.some(e => e.code === 'file-too-large')) {
        setError('File exceeds maximum size of 25 MB.');
      } else {
        setError(rejection.errors[0]?.message || 'File rejected.');
      }
      return;
    }

    if (acceptedFiles.length > 0) {
      const f = acceptedFiles[0];
      const ext = '.' + f.name.split('.').pop()?.toLowerCase();
      if (BLOCKED_EXTENSIONS.includes(ext)) {
        setError(`File type "${ext}" is not allowed.`);
        return;
      }
      setFile(f);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxSize: MAX_FILE_SIZE,
    multiple: false,
  });

  const handleRemoveFile = () => {
    setFile(null);
    setError('');
    setProgress(0);
  };

  // Step 2: Upload file to existing slug
  const handleUpload = async () => {
    if (!file) return;

    setError('');
    setUploading(true);
    setProgress(0);

    const formData = new FormData();
    formData.append('file', file);

    try {
      await axios.put(`${API_BASE}/api/file/${activeSlug}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const pct = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
          setProgress(pct);
        },
      });

      setUploaded(true);
      toast.success('File uploaded successfully!');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to upload file.';
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  // Reset everything to start fresh
  const handleNewUpload = () => {
    setUsername('');
    setPassword('');
    setExpiry('1d');
    setBurnAfterRead(false);
    setUploaderOpen(false);
    setActiveSlug('');
    setFile(null);
    setUploading(false);
    setProgress(0);
    setUploaded(false);
    setError('');
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 pt-16">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1 flex items-center gap-3"><img src={quickpasteLogo} alt="QuickPaste" className="w-8 h-8" />QuickPaste</h1>
            <p className="text-gray-500 text-sm">Upload & share files — no account needed.</p>
          </div>
          <Link to="/" className="text-sm text-gray-500 hover:text-white transition-colors">
            ← Text Paste
          </Link>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 bg-red-900/30 border border-red-700 text-red-400 rounded-lg px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {/* ========= STEP 1: Username Setup ========= */}
        {!uploaderOpen && (
          <div className="space-y-6">
            {/* Username */}
            <div className="space-y-2">
              <label className="text-sm text-gray-400">Choose a username (your shareable link)</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. my-file, project-assets"
                maxLength={30}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-600">3-30 characters. Letters, numbers, hyphens, underscores only.</p>
            </div>

            {/* Password (optional) */}
            <div className="space-y-2">
              <label className="text-sm text-gray-400">Password (optional)</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Leave empty for no password"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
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
                <span className="text-xs text-red-400">File will be destroyed after first download</span>
              )}
            </div>

            {/* Continue button */}
            <button
              onClick={handleCreateEntry}
              disabled={loading}
              className={`w-full py-3 rounded-xl text-base font-semibold transition-all cursor-pointer ${
                loading
                  ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              {loading ? 'Reserving...' : 'Continue to Upload'}
            </button>

            {/* Link to view file page */}
            <Link
              to="/view-file"
              className="block w-full text-center py-3 rounded-xl text-base font-semibold bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white transition-all"
            >
              View a File by Username
            </Link>
          </div>
        )}

        {/* ========= STEP 2: File Upload ========= */}
        {uploaderOpen && !uploaded && (
          <div className="space-y-6">
            {/* Info bar */}
            <div className="bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 flex items-center justify-between">
              <span className="text-sm text-gray-400">
                Username: <span className="text-blue-400 font-mono">{activeSlug}</span>
              </span>
            </div>

            {/* Dropzone — only show when no file selected */}
            {!file && (
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-xl p-16 text-center cursor-pointer transition-all ${
                  isDragActive
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'border-gray-700 hover:border-gray-500 bg-gray-900'
                }`}
              >
                <input {...getInputProps()} />
                <div className="text-5xl mb-4">📁</div>
                <p className="text-gray-300 text-lg font-medium mb-2">
                  {isDragActive ? 'Drop the file here...' : 'Drag & drop a file here, or click to browse'}
                </p>
                <p className="text-gray-600 text-sm">Max file size: 25 MB</p>
                <p className="text-gray-700 text-xs mt-2">
                  Blocked: {BLOCKED_EXTENSIONS.join(', ')}
                </p>
              </div>
            )}

            {/* File preview card */}
            {file && (
              <>
                <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
                  <div className="flex items-center gap-4">
                    <span className="text-4xl">{getFileIcon(file.name, file.type)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium truncate">{file.name}</p>
                      <p className="text-gray-500 text-sm">
                        {formatFileSize(file.size)} · {file.type || 'Unknown type'}
                      </p>
                    </div>
                    <button
                      onClick={handleRemoveFile}
                      className="text-gray-500 hover:text-red-400 transition-colors text-sm cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {/* Progress bar */}
                {uploading && (
                  <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-400">Uploading...</span>
                      <span className="text-sm text-blue-400 font-mono">{progress}%</span>
                    </div>
                    <div className="w-full bg-gray-800 rounded-full h-2.5">
                      <div
                        className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Upload button */}
                <button
                  onClick={handleUpload}
                  disabled={uploading}
                  className={`w-full py-3 rounded-xl text-base font-semibold transition-all cursor-pointer ${
                    uploading
                      ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {uploading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Uploading...
                    </span>
                  ) : (
                    'Upload File'
                  )}
                </button>
              </>
            )}
          </div>
        )}

        {/* ========= SUCCESS: Share Username ========= */}
        {uploaded && (
          <div className="space-y-4">
            <div className="bg-green-900/20 border border-green-700 rounded-xl p-5 text-center">
              <span className="text-4xl block mb-3">✅</span>
              <p className="text-green-400 font-semibold text-lg">File uploaded successfully!</p>
            </div>

            <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
              <p className="text-sm text-gray-400 mb-2">Share this username with others to let them download your file:</p>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={activeSlug}
                  readOnly
                  className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-blue-400 font-mono focus:outline-none"
                />
                <CopyButton text={activeSlug} />
              </div>
              {burnAfterRead && (
                <p className="mt-2 text-xs text-red-400">
                  Warning: This is a burn-after-read file. It will be destroyed after the first download.
                </p>
              )}

              {/* QR Code */}
              <div className="mt-4 pt-4 border-t border-gray-700 flex flex-col items-center gap-3">
                <p className="text-xs text-gray-500">Scan to share</p>
                <QRCodeCanvas
                  id="file-qr"
                  value={`${window.location.origin}${import.meta.env.BASE_URL}f/${activeSlug}`}
                  size={160}
                  bgColor="#111827"
                  fgColor="#e5e7eb"
                  level="M"
                />
                <button
                  onClick={() => {
                    const canvas = document.getElementById('file-qr');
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

            <button
              onClick={handleNewUpload}
              className="w-full py-3 rounded-xl text-base font-semibold bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white transition-all cursor-pointer"
            >
              Upload Another File
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
