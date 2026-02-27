import { Link } from 'react-router-dom';
import quickpasteLogo from '../assets/quickpaste-logo.svg';

function AboutPage() {
  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 pt-16">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold mb-8 flex items-center gap-3" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
          <img src={quickpasteLogo} alt="QuickPaste" className="w-8 h-8" />
          About QuickPaste
        </h1>

        {/* What is this? */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-purple-400 mb-3">What is this?</h2>
          <p className="text-gray-300 leading-relaxed">
            QuickPaste is an instant copy &amp; share platform. Share code snippets, notes, 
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

        {/* Features */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-purple-400 mb-3">Features</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { icon: '🔐', title: 'E2E Encryption', desc: 'AES-256-GCM encryption — server never sees your data' },
              { icon: '⏱️', title: 'Live Countdown', desc: 'Real-time expiry timer with color-coded urgency' },
              { icon: '📝', title: 'Markdown Preview', desc: 'Write and preview markdown in real-time' },
              { icon: '🔥', title: 'Burn After Read', desc: 'Self-destructing pastes and files after first view' },
              { icon: '🔍', title: 'Syntax Auto-detect', desc: 'Automatic language detection with syntax highlighting' },
              { icon: '📋', title: 'Clipboard Paste', desc: 'Paste images directly from clipboard with Ctrl+V' },
              { icon: '📊', title: 'View Analytics', desc: 'Track view and download counts' },
              { icon: '📱', title: 'QR Code Sharing', desc: 'Scan-to-share QR codes for every paste and file' },
            ].map((f) => (
              <div key={f.title} className="bg-gray-900 border border-gray-800 rounded-lg p-4 flex items-start gap-3">
                <span className="text-2xl">{f.icon}</span>
                <div>
                  <h3 className="text-sm font-semibold text-white">{f.title}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Privacy & Security */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-purple-400 mb-3">Privacy &amp; Security</h2>
          <ul className="space-y-2 text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-green-400 mt-1">✓</span>
              No account or login required
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400 mt-1">✓</span>
              No tracking, no analytics cookies, no third-party scripts
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400 mt-1">✓</span>
              Optional end-to-end encryption — the server cannot read your content
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400 mt-1">✓</span>
              Password protection with bcrypt hashing
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400 mt-1">✓</span>
              Burn-after-read option for one-time sharing
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400 mt-1">✓</span>
              Auto-expiry — content is permanently deleted after the set duration
            </li>
          </ul>
        </section>

        {/* Fair Use Policy */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-purple-400 mb-3">Fair Use Policy</h2>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 text-sm text-gray-400 space-y-3">
            <p>
              QuickPaste is a free, community-oriented tool designed for <strong className="text-gray-200">fair and responsible use</strong>. 
              By using this service, you agree to the following:
            </p>
            <ul className="space-y-2 list-disc list-inside">
              <li>Do not upload illegal, harmful, or copyrighted content without authorization.</li>
              <li>Do not use the platform for spam, phishing, malware distribution, or any malicious activity.</li>
              <li>Do not attempt to overload, abuse, or exploit the service infrastructure.</li>
              <li>Executable and dangerous file types (.exe, .bat, .sh, .cmd, .msi, .ps1, .php) are blocked for safety.</li>
              <li>Maximum file size is limited to 25 MB per upload.</li>
              <li>The developer reserves the right to remove any content that violates these guidelines without notice.</li>
            </ul>
            <p className="text-gray-500">
              This service is provided &quot;as is&quot; without warranties of any kind. Use it responsibly.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-purple-400 mb-3">FAQ</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-medium text-gray-100 mb-1">Is this really free?</h3>
              <p className="text-gray-400">
                Yes, 100% free. No hidden charges, no premium tiers, no ads. Built using free-tier cloud services.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-100 mb-1">What&apos;s the maximum file size?</h3>
              <p className="text-gray-400">
                Files up to 25MB are supported. Dangerous file extensions (.exe, .bat, etc.) are blocked for security.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-100 mb-1">How long do pastes/files last?</h3>
              <p className="text-gray-400">
                You choose: 1 hour, 1 day, 7 days, 30 days, or never expire. Burn-after-read content is destroyed after one view.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-100 mb-1">Is my data really encrypted?</h3>
              <p className="text-gray-400">
                When you enable encryption, your content is encrypted in your browser using AES-256-GCM before being sent to the server. 
                The decryption key is stored only in the URL hash fragment, which is never transmitted to the server.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-100 mb-1">Can I edit my paste after creating it?</h3>
              <p className="text-gray-400">
                Yes! As long as you have the username, you can update the content of your paste.
              </p>
            </div>
          </div>
        </section>

        {/* Tech Stack */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-purple-400 mb-3">Tech Stack</h2>
          <div className="flex flex-wrap gap-2">
            {['React', 'Vite', 'Tailwind CSS', 'Node.js', 'Express', 'MongoDB', 'Cloudinary', 'Web Crypto API', 'Highlight.js'].map((tech) => (
              <span key={tech} className="px-3 py-1.5 bg-gray-900 border border-gray-700 rounded-full text-xs text-gray-300 font-medium">
                {tech}
              </span>
            ))}
          </div>
        </section>

        {/* Developer */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-purple-400 mb-3">Developer</h2>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center text-2xl font-bold text-white shrink-0">
                YS
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Yashwanth S</h3>
                <p className="text-gray-500 text-sm">Full-Stack Developer</p>
              </div>
            </div>
            <p className="text-gray-400 text-sm mb-5">
              Built with passion as a personal project to provide a fast, private, and no-login-required sharing tool for everyone.
            </p>
            <div className="flex flex-wrap gap-3">
              {/* LinkedIn */}
              <a
                href="https://www.linkedin.com/in/yashwanth-s-2661b0371/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 bg-[#0A66C2]/10 border border-[#0A66C2]/30 hover:border-[#0A66C2]/60 rounded-lg text-sm text-[#0A66C2] hover:text-[#0A66C2] transition-colors"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
                LinkedIn
              </a>
              {/* GitHub */}
              <a
                href="https://github.com/Yashwanthspl/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 bg-gray-800 border border-gray-700 hover:border-gray-500 rounded-lg text-sm text-gray-300 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
                </svg>
                GitHub
              </a>
              {/* Email */}
              <a
                href="mailto:yashwanthslp@gmail.com"
                className="flex items-center gap-2 px-4 py-2 bg-red-900/10 border border-red-700/30 hover:border-red-700/60 rounded-lg text-sm text-red-400 hover:text-red-300 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                yashwanthslp@gmail.com
              </a>
            </div>
          </div>
        </section>

        {/* CTA */}
        <div className="border-t border-gray-800 pt-8 text-center mb-10">
          <p className="text-gray-500 mb-4">Ready to share something?</p>
          <div className="flex justify-center gap-4">
            <Link
              to="/"
              className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors text-sm font-medium"
            >
              New Paste
            </Link>
            <Link
              to="/"
              className="px-6 py-2 bg-gray-800 hover:bg-gray-700 text-gray-100 rounded-lg transition-colors text-sm font-medium border border-gray-700"
            >
              Upload File
            </Link>
          </div>
        </div>

        {/* Copyright & Legal */}
        <footer className="border-t border-gray-800 pt-6 pb-4 text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            <img src={quickpasteLogo} alt="QuickPaste" className="w-5 h-5" />
            <span className="text-sm font-semibold text-gray-400">QuickPaste</span>
          </div>
          <p className="text-xs text-gray-600">
            &copy; {currentYear} QuickPaste. All rights reserved.
          </p>
          <p className="text-xs text-gray-700 max-w-lg mx-auto leading-relaxed">
            This software is provided &quot;as is&quot;, without warranty of any kind, express or implied. 
            The developer is not liable for any claims, damages, or other liability arising from the use of this service. 
            Content shared through QuickPaste is the sole responsibility of the uploader.
          </p>
          <p className="text-xs text-gray-700">
            Designed &amp; developed with care by{' '}
            <a href="https://github.com/Yashwanthspl/" target="_blank" rel="noopener noreferrer" className="text-purple-500 hover:text-purple-400 transition-colors">
              Yashwanth S
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}

export default AboutPage;
