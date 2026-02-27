import { useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import quickpasteLogo from '../assets/quickpaste-logo.svg';
import axios from 'axios';
import toast from 'react-hot-toast';
import { QRCodeCanvas } from 'qrcode.react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CopyButton from '../components/CopyButton';
import formatFileSize from '../utils/formatFileSize';
import { generateKey, exportKey, encryptContent } from '../utils/encryption';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

const EXPIRY_OPTIONS = [
  { label: '1 Hour', value: '1h' },
  { label: '1 Day', value: '1d' },
  { label: '7 Days', value: '7d' },
  { label: '30 Days', value: '30d' },
  { label: 'Never', value: 'never' },
];

const BLOCKED_EXTENSIONS = ['.exe', '.bat', '.sh', '.cmd', '.msi', '.ps1', '.php'];
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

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

export default function HomePage() {
  // Tab: 'paste' or 'file'
  const [activeTab, setActiveTab] = useState('paste');

  // ===== Shared state =====
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [expiry, setExpiry] = useState('1d');
  const [burnAfterRead, setBurnAfterRead] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ===== Paste state =====
  const [editorOpen, setEditorOpen] = useState(false);
  const [pasteSlug, setPasteSlug] = useState('');
  const [content, setContent] = useState('');
  const [saved, setSaved] = useState(false);
  const [markdownPreview, setMarkdownPreview] = useState(false);
  const [encryptionEnabled, setEncryptionEnabled] = useState(false);
  const [encryptionKey, setEncryptionKey] = useState(''); // base64 key for sharing

  // ===== File state =====
  const [uploaderOpen, setUploaderOpen] = useState(false);
  const [fileSlug, setFileSlug] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploaded, setUploaded] = useState(false);
  const editorRef = useRef(null);

  // ===== Paste handlers =====
  const handleCreatePaste = async () => {
    setError('');
    if (!username.trim()) { setError('Username is required.'); return; }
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
      setPasteSlug(username.trim().toLowerCase());
      setEditorOpen(true);
      toast.success('Username reserved! Write your content below.');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to create paste.';
      setError(msg); toast.error(msg);
    } finally { setLoading(false); }
  };

  const handleSaveContent = async () => {
    setError('');
    if (!content.trim()) { setError('Content cannot be empty.'); return; }
    if (content.length > 500000) { setError('Content exceeds maximum length of 500,000 characters.'); return; }
    setLoading(true);
    try {
      let finalContent = content;
      if (encryptionEnabled) {
        const key = await generateKey();
        finalContent = await encryptContent(content, key);
        const keyStr = await exportKey(key);
        setEncryptionKey(keyStr);
      }
      await axios.put(`${API_BASE}/api/paste/${pasteSlug}`, { content: finalContent });
      setSaved(true);
      toast.success(encryptionEnabled ? 'Encrypted & saved!' : 'Content saved successfully!');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to save content.';
      setError(msg); toast.error(msg);
    } finally { setLoading(false); }
  };

  const handleNewPaste = () => {
    setUsername(''); setPassword(''); setExpiry('1d'); setBurnAfterRead(false);
    setEditorOpen(false); setPasteSlug(''); setContent('');
    setSaved(false); setError(''); setMarkdownPreview(false);
    setEncryptionEnabled(false); setEncryptionKey('');
  };

  // ===== File handlers =====
  const handleCreateFileEntry = async () => {
    setError('');
    if (!username.trim()) { setError('Username is required.'); return; }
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
      setFileSlug(username.trim().toLowerCase());
      setUploaderOpen(true);
      toast.success('Username reserved! Upload your file below.');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to reserve username.';
      setError(msg); toast.error(msg);
    } finally { setLoading(false); }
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
      if (BLOCKED_EXTENSIONS.includes(ext)) { setError(`File type "${ext}" is not allowed.`); return; }
      setFile(f);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, maxSize: MAX_FILE_SIZE, multiple: false,
  });

  const handleRemoveFile = () => { setFile(null); setError(''); setProgress(0); };

  const handleUpload = async () => {
    if (!file) return;
    setError(''); setUploading(true); setProgress(0);
    const formData = new FormData();
    formData.append('file', file);
    try {
      await axios.put(`${API_BASE}/api/file/${fileSlug}/upload`, formData, {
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
      setError(msg); toast.error(msg);
    } finally { setUploading(false); }
  };

  const handleNewUpload = () => {
    setUsername(''); setPassword(''); setExpiry('1d'); setBurnAfterRead(false);
    setUploaderOpen(false); setFileSlug(''); setFile(null);
    setUploading(false); setProgress(0); setUploaded(false); setError('');
  };

  // Clipboard image paste handler (for file upload tab)
  const handleClipboardPaste = useCallback((e) => {
    if (activeTab !== 'file' || !uploaderOpen || uploaded) return;
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const blob = item.getAsFile();
        if (blob) {
          const ext = item.type.split('/')[1] || 'png';
          const pastedFile = new File([blob], `clipboard-${Date.now()}.${ext}`, { type: item.type });
          setFile(pastedFile);
          toast.success('Image pasted from clipboard!');
        }
        return;
      }
    }
  }, [activeTab, uploaderOpen, uploaded]);

  // Switch tab — only when not mid-flow
  const switchTab = (tab) => {
    if (editorOpen || uploaderOpen || uploaded) return;
    setActiveTab(tab);
    setError('');
  };

  const isInFlow = editorOpen || uploaderOpen || uploaded;

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 pt-16">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <img src={quickpasteLogo} alt="QuickPaste" className="w-8 h-8" />
            QuickPaste
          </h1>
          <p className="text-gray-500 text-sm">Instant copy &amp; share — no account needed.</p>
        </div>

        {/* Tab Switcher */}
        {!isInFlow && (
          <div className="flex mb-6 bg-gray-900 rounded-xl p-1 border border-gray-700">
            <button
              onClick={() => switchTab('paste')}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                activeTab === 'paste'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Text Paste
            </button>
            <button
              onClick={() => switchTab('file')}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                activeTab === 'file'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              File Upload
            </button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-4 bg-red-900/30 border border-red-700 text-red-400 rounded-lg px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {/* ============================================================ */}
        {/* ===== TEXT PASTE TAB ===== */}
        {/* ============================================================ */}
        {activeTab === 'paste' && (
          <>
            {/* STEP 1: Username Setup */}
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
                    type="text" value={username} onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. my-code-snippet" maxLength={30}
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-600">3-30 chars: letters, numbers, hyphens, underscores</p>
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Password <span className="text-gray-600">(optional)</span></label>
                  <input
                    type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                    placeholder="Set a password to protect your paste"
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Expiry */}
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Expiry</label>
                  <div className="flex flex-wrap gap-2">
                    {EXPIRY_OPTIONS.map((opt) => (
                      <button key={opt.value} onClick={() => setExpiry(opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                          expiry === opt.value ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200'
                        }`}
                      >{opt.label}</button>
                    ))}
                  </div>
                </div>

                {/* Burn After Read */}
                <div className="flex items-center gap-3">
                  <label className="text-sm text-gray-400 shrink-0">Burn After Read</label>
                  <button onClick={() => setBurnAfterRead(!burnAfterRead)}
                    className={`relative w-11 h-6 rounded-full transition-colors duration-200 cursor-pointer ${burnAfterRead ? 'bg-red-500' : 'bg-gray-700'}`}
                  >
                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform duration-200 ${burnAfterRead ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                  {burnAfterRead && <span className="text-xs text-red-400">Content will be destroyed after first view</span>}
                </div>

                {/* Submit */}
                <button onClick={handleCreatePaste} disabled={loading || !username.trim()}
                  className={`w-full py-3 rounded-xl text-base font-semibold transition-all cursor-pointer ${
                    loading || !username.trim() ? 'bg-gray-700 text-gray-500 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                      Creating...
                    </span>
                  ) : 'Continue to Editor'}
                </button>

                {/* Divider */}
                <div className="relative py-4">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-700" /></div>
                  <div className="relative flex justify-center text-sm"><span className="bg-gray-900 px-4 text-gray-500">or access an existing paste</span></div>
                </div>

                <Link to="/view" className="block w-full text-center py-3 rounded-xl text-base font-semibold bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white transition-all">
                  View a Paste by Username
                </Link>
              </div>
            )}

            {/* STEP 2: Text Editor */}
            {editorOpen && (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-gray-900 border border-gray-700 rounded-xl px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-500">Editing as:</span>
                    <span className="text-blue-400 font-mono font-semibold">{pasteSlug}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {/* Markdown Preview Toggle */}
                    <button onClick={() => setMarkdownPreview(!markdownPreview)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                        markdownPreview ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      {markdownPreview ? 'Edit' : 'Preview MD'}
                    </button>
                    {/* E2E Encryption Toggle */}
                    <button onClick={() => setEncryptionEnabled(!encryptionEnabled)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                        encryptionEnabled ? 'bg-green-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      {encryptionEnabled ? 'Encrypted' : 'Encrypt'}
                    </button>
                    <button onClick={handleNewPaste} className="text-sm text-gray-500 hover:text-white transition-colors cursor-pointer">New Paste</button>
                  </div>
                </div>

                {encryptionEnabled && (
                  <div className="bg-green-900/20 border border-green-700 rounded-lg px-4 py-2.5 text-sm text-green-400 flex items-center gap-2">
                    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    <span>End-to-end encryption enabled. Content will be encrypted before leaving your browser. Only people with the share link can decrypt it.</span>
                  </div>
                )}

                {/* Editor / Markdown Preview */}
                {markdownPreview ? (
                  <div className="w-full min-h-[400px] bg-gray-900 border border-gray-700 rounded-xl p-6 overflow-auto prose prose-invert prose-sm max-w-none">
                    {content.trim() ? (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
                    ) : (
                      <p className="text-gray-600 italic">Nothing to preview. Start typing in the editor.</p>
                    )}
                  </div>
                ) : (
                  <textarea ref={editorRef} value={content} onChange={(e) => { setContent(e.target.value); setSaved(false); }}
                    placeholder="Paste your text, code, or notes here..." autoFocus
                    className="w-full min-h-[400px] bg-gray-900 border border-gray-700 rounded-xl p-4 text-gray-100 font-mono text-sm resize-y focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-gray-600"
                  />
                )}

                <div className="flex items-center justify-between bg-gray-900 border border-gray-700 rounded-lg px-4 py-2">
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>{content.length.toLocaleString()} chars</span>
                    <span>{content ? content.split(/\s+/).filter(Boolean).length.toLocaleString() : 0} words</span>
                    <span>{content ? content.split('\n').length : 0} lines</span>
                  </div>
                  <span className={`text-xs font-mono ${content.length > 500000 ? 'text-red-400' : 'text-gray-600'}`}>
                    {content.length > 0 ? `${Math.round((content.length / 500000) * 100)}%` : '0%'} used
                  </span>
                </div>

                <button onClick={handleSaveContent} disabled={loading || !content.trim()}
                  className={`w-full py-3 rounded-xl text-base font-semibold transition-all cursor-pointer ${
                    loading || !content.trim() ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      : saved ? 'bg-green-600 hover:bg-green-500 text-white' : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                      Saving...
                    </span>
                  ) : saved ? 'Saved ✓' : 'Save Content'}
                </button>

                {saved && (
                  <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
                    <p className="text-sm text-gray-400 mb-2">Others can access your paste using this username:</p>
                    <div className="flex items-center gap-3">
                      <input type="text" value={pasteSlug} readOnly className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-blue-400 font-mono focus:outline-none" />
                      <CopyButton text={pasteSlug} />
                    </div>
                    <p className="mt-3 text-xs text-gray-600">
                      Tell them to visit this site and enter <span className="text-blue-400 font-mono">{pasteSlug}</span> to view your content.
                    </p>
                    {burnAfterRead && <p className="mt-2 text-xs text-red-400">Warning: This is a burn-after-read paste. It will be destroyed after the first view.</p>}

                    {/* Encrypted share link */}
                    {encryptionEnabled && encryptionKey && (
                      <div className="mt-4 pt-4 border-t border-gray-700">
                        <p className="text-sm text-green-400 mb-2 flex items-center gap-2">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                          </svg>
                          Encrypted — share this full link (includes decryption key):
                        </p>
                        <div className="flex items-center gap-3">
                          <input type="text"
                            value={`${window.location.origin}${import.meta.env.BASE_URL}p/${pasteSlug}#key=${encryptionKey}`}
                            readOnly
                            className="flex-1 bg-gray-800 border border-green-700 rounded-lg px-3 py-2 text-xs text-green-400 font-mono focus:outline-none"
                          />
                          <CopyButton text={`${window.location.origin}${import.meta.env.BASE_URL}p/${pasteSlug}#key=${encryptionKey}`} />
                        </div>
                        <p className="mt-2 text-xs text-yellow-500">Anyone with this link can decrypt the content. Without the key, it&apos;s unreadable.</p>
                      </div>
                    )}

                    {/* QR Code */}
                    <div className="mt-4 pt-4 border-t border-gray-700 flex flex-col items-center gap-3">
                      <p className="text-xs text-gray-500">Scan to share</p>
                      <QRCodeCanvas id="paste-qr"
                        value={encryptionEnabled && encryptionKey
                          ? `${window.location.origin}${import.meta.env.BASE_URL}p/${pasteSlug}#key=${encryptionKey}`
                          : `${window.location.origin}${import.meta.env.BASE_URL}p/${pasteSlug}`
                        }
                        size={160} bgColor="#111827" fgColor="#e5e7eb" level="M"
                      />
                      <button onClick={() => {
                        const canvas = document.getElementById('paste-qr');
                        const url = canvas.toDataURL('image/png');
                        const a = document.createElement('a');
                        a.href = url; a.download = `${pasteSlug}-qr.png`; a.click();
                      }} className="text-xs text-blue-400 hover:text-blue-300 transition-colors cursor-pointer">Download QR</button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ============================================================ */}
        {/* ===== FILE UPLOAD TAB ===== */}
        {/* ============================================================ */}
        {activeTab === 'file' && (
          <>
            {/* STEP 1: Username Setup */}
            {!uploaderOpen && !uploaded && (
              <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-white mb-1">Upload a File</h2>
                  <p className="text-gray-500 text-sm">Choose a username to share your file. Others will access it using this name.</p>
                </div>

                {/* Username */}
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Username <span className="text-red-400">*</span></label>
                  <input type="text" value={username} onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. my-file, project-assets" maxLength={30}
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-600">3-30 chars: letters, numbers, hyphens, underscores</p>
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Password <span className="text-gray-600">(optional)</span></label>
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                    placeholder="Leave empty for no password"
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Expiry */}
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Expiry</label>
                  <div className="flex flex-wrap gap-2">
                    {EXPIRY_OPTIONS.map((opt) => (
                      <button key={opt.value} onClick={() => setExpiry(opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                          expiry === opt.value ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200'
                        }`}
                      >{opt.label}</button>
                    ))}
                  </div>
                </div>

                {/* Burn After Read */}
                <div className="flex items-center gap-3">
                  <label className="text-sm text-gray-400 shrink-0">Burn After Read</label>
                  <button onClick={() => setBurnAfterRead(!burnAfterRead)}
                    className={`relative w-11 h-6 rounded-full transition-colors duration-200 cursor-pointer ${burnAfterRead ? 'bg-red-500' : 'bg-gray-700'}`}
                  >
                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform duration-200 ${burnAfterRead ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                  {burnAfterRead && <span className="text-xs text-red-400">File will be destroyed after first download</span>}
                </div>

                {/* Continue */}
                <button onClick={handleCreateFileEntry} disabled={loading || !username.trim()}
                  className={`w-full py-3 rounded-xl text-base font-semibold transition-all cursor-pointer ${
                    loading || !username.trim() ? 'bg-gray-700 text-gray-500 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {loading ? 'Reserving...' : 'Continue to Upload'}
                </button>

                {/* Divider */}
                <div className="relative py-4">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-700" /></div>
                  <div className="relative flex justify-center text-sm"><span className="bg-gray-900 px-4 text-gray-500">or access an existing file</span></div>
                </div>

                <Link to="/view-file" className="block w-full text-center py-3 rounded-xl text-base font-semibold bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white transition-all">
                  View a File by Username
                </Link>
              </div>
            )}

            {/* STEP 2: File Upload */}
            {uploaderOpen && !uploaded && (
              <div className="space-y-6">
                <div className="bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 flex items-center justify-between">
                  <span className="text-sm text-gray-400">Username: <span className="text-blue-400 font-mono">{fileSlug}</span></span>
                  <button onClick={handleNewUpload} className="text-sm text-gray-500 hover:text-white transition-colors cursor-pointer">Start Over</button>
                </div>

                {!file && (
                  <div {...getRootProps()} onPaste={handleClipboardPaste}
                    className={`border-2 border-dashed rounded-xl p-16 text-center cursor-pointer transition-all ${
                      isDragActive ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700 hover:border-gray-500 bg-gray-900'
                    }`}
                  >
                    <input {...getInputProps()} />
                    <div className="text-5xl mb-4">📁</div>
                    <p className="text-gray-300 text-lg font-medium mb-2">
                      {isDragActive ? 'Drop the file here...' : 'Drag & drop a file here, or click to browse'}
                    </p>
                    <p className="text-blue-400 text-sm mb-1 flex items-center justify-center gap-1.5">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                      Or paste an image from clipboard (Ctrl+V)
                    </p>
                    <p className="text-gray-600 text-sm">Max file size: 25 MB</p>
                    <p className="text-gray-700 text-xs mt-2">Blocked: {BLOCKED_EXTENSIONS.join(', ')}</p>
                  </div>
                )}

                {file && (
                  <>
                    <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
                      <div className="flex items-center gap-4">
                        <span className="text-4xl">{getFileIcon(file.name, file.type)}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-white font-medium truncate">{file.name}</p>
                          <p className="text-gray-500 text-sm">{formatFileSize(file.size)} · {file.type || 'Unknown type'}</p>
                        </div>
                        <button onClick={handleRemoveFile} className="text-gray-500 hover:text-red-400 transition-colors text-sm cursor-pointer">Remove</button>
                      </div>
                    </div>

                    {uploading && (
                      <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-gray-400">Uploading...</span>
                          <span className="text-sm text-blue-400 font-mono">{progress}%</span>
                        </div>
                        <div className="w-full bg-gray-800 rounded-full h-2.5">
                          <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                    )}

                    <button onClick={handleUpload} disabled={uploading}
                      className={`w-full py-3 rounded-xl text-base font-semibold transition-all cursor-pointer ${
                        uploading ? 'bg-gray-700 text-gray-500 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500 text-white'
                      }`}
                    >
                      {uploading ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                          Uploading...
                        </span>
                      ) : 'Upload File'}
                    </button>
                  </>
                )}
              </div>
            )}

            {/* SUCCESS */}
            {uploaded && (
              <div className="space-y-4">
                <div className="bg-green-900/20 border border-green-700 rounded-xl p-5 text-center">
                  <span className="text-4xl block mb-3">✅</span>
                  <p className="text-green-400 font-semibold text-lg">File uploaded successfully!</p>
                </div>

                <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
                  <p className="text-sm text-gray-400 mb-2">Share this username with others to let them download your file:</p>
                  <div className="flex items-center gap-3">
                    <input type="text" value={fileSlug} readOnly className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-blue-400 font-mono focus:outline-none" />
                    <CopyButton text={fileSlug} />
                  </div>
                  {burnAfterRead && <p className="mt-2 text-xs text-red-400">Warning: This is a burn-after-read file. It will be destroyed after the first download.</p>}

                  {/* QR Code */}
                  <div className="mt-4 pt-4 border-t border-gray-700 flex flex-col items-center gap-3">
                    <p className="text-xs text-gray-500">Scan to share</p>
                    <QRCodeCanvas id="file-qr"
                      value={`${window.location.origin}${import.meta.env.BASE_URL}f/${fileSlug}`}
                      size={160} bgColor="#111827" fgColor="#e5e7eb" level="M"
                    />
                    <button onClick={() => {
                      const canvas = document.getElementById('file-qr');
                      const url = canvas.toDataURL('image/png');
                      const a = document.createElement('a');
                      a.href = url; a.download = `${fileSlug}-qr.png`; a.click();
                    }} className="text-xs text-blue-400 hover:text-blue-300 transition-colors cursor-pointer">Download QR</button>
                  </div>
                </div>

                <button onClick={handleNewUpload}
                  className="w-full py-3 rounded-xl text-base font-semibold bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white transition-all cursor-pointer"
                >Upload Another File</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
