/**
 * Converts bytes to a human-readable file size string.
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size (e.g. "2.4 MB", "340 KB")
 */
export default function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';

  const units = ['Bytes', 'KB', 'MB', 'GB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const size = bytes / Math.pow(k, i);

  return `${size % 1 === 0 ? size : size.toFixed(1)} ${units[i]}`;
}
