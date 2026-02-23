import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 pt-16 flex items-center justify-center">
      <div className="text-center px-4">
        <h1
          className="text-6xl font-bold text-gray-700 mb-4"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          404
        </h1>
        <p className="text-xl text-gray-400 mb-8">Page not found</p>
        <p className="text-gray-500 mb-8 max-w-md mx-auto">
          The page you're looking for doesn't exist or may have been removed.
        </p>
        <Link
          to="/"
          className="inline-block px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors text-sm font-medium"
        >
          Go to homepage
        </Link>
      </div>
    </div>
  );
}

export default NotFoundPage;
