import { Link } from 'react-router-dom';

function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 pt-16">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold mb-8" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
          About NoLogin
        </h1>

        {/* What is this? */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-purple-400 mb-3">What is this?</h2>
          <p className="text-gray-300 leading-relaxed">
            NoLogin is an anonymous text and file sharing platform. Share code snippets, notes, 
            or files instantly — no account required. Set a custom username as your shareable link, 
            optionally protect it with a password, and share it with anyone.
          </p>
        </section>

        {/* How it works */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-purple-400 mb-3">How it works</h2>
          <div className="space-y-3 text-gray-300">
            <div className="flex items-start gap-3">
              <span className="text-purple-400 font-bold mt-0.5">1.</span>
              <p><strong>Create a paste:</strong> Choose a unique username, optionally set a password and expiry, then write your content in the editor.</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-purple-400 font-bold mt-0.5">2.</span>
              <p><strong>Upload a file:</strong> Drag and drop or select a file (up to 25MB). Set expiry or burn-after-read options.</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-purple-400 font-bold mt-0.5">3.</span>
              <p><strong>Share the link:</strong> Get a short, shareable URL. Recipients can view the paste or download the file instantly.</p>
            </div>
          </div>
        </section>

        {/* Privacy */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-purple-400 mb-3">Privacy</h2>
          <ul className="space-y-2 text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-green-400 mt-1">✓</span>
              No account or login required
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400 mt-1">✓</span>
              No tracking, no analytics, no cookies
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400 mt-1">✓</span>
              Optional password protection with bcrypt hashing
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400 mt-1">✓</span>
              Burn-after-read option for one-time sharing
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400 mt-1">✓</span>
              Auto-expiry — content is deleted after the set duration
            </li>
          </ul>
        </section>

        {/* FAQ */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-purple-400 mb-3">FAQ</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-medium text-gray-100 mb-1">Is this really free?</h3>
              <p className="text-gray-400">
                Yes, 100%. Built entirely using free resources from the GitHub Student Developer Pack.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-100 mb-1">What's the maximum file size?</h3>
              <p className="text-gray-400">
                Files up to 25MB are supported. Dangerous file extensions (.exe, .bat, etc.) are blocked.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-100 mb-1">How long do pastes/files last?</h3>
              <p className="text-gray-400">
                You choose: 1 hour, 1 day, 7 days, 30 days, or never expire. Burn-after-read content is destroyed after one view.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-100 mb-1">Can I edit my paste after creating it?</h3>
              <p className="text-gray-400">
                Yes! As long as you have the username, you can update the content and language of your paste.
              </p>
            </div>
          </div>
        </section>

        {/* Footer CTA */}
        <div className="border-t border-gray-800 pt-8 text-center">
          <p className="text-gray-500 mb-4">Ready to share something?</p>
          <div className="flex justify-center gap-4">
            <Link
              to="/"
              className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors text-sm font-medium"
            >
              New Paste
            </Link>
            <Link
              to="/upload"
              className="px-6 py-2 bg-gray-800 hover:bg-gray-700 text-gray-100 rounded-lg transition-colors text-sm font-medium border border-gray-700"
            >
              Upload File
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AboutPage;
