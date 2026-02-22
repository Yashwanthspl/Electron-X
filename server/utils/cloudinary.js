import { v2 as cloudinary } from 'cloudinary';

/**
 * Configure Cloudinary SDK. Must be called after env vars are loaded.
 */
export const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
};

/**
 * Upload a file buffer to Cloudinary.
 * @param {Buffer} buffer - The file buffer
 * @param {string} originalname - Original file name
 * @param {string} mimetype - MIME type of the file
 * @returns {Promise<{ url: string, public_id: string }>}
 */
export const uploadToCloudinary = (buffer, originalname, mimetype) => {
  return new Promise((resolve, reject) => {
    // Determine resource_type from mimetype
    let resourceType = 'auto';
    if (mimetype && mimetype.startsWith('image/')) {
      resourceType = 'image';
    } else if (mimetype && mimetype.startsWith('video/')) {
      resourceType = 'video';
    } else {
      resourceType = 'raw';
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: resourceType,
        folder: 'nologin-clone',
        public_id: originalname.split('.')[0] + '_' + Date.now(),
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve({
            url: result.secure_url,
            public_id: result.public_id,
          });
        }
      }
    );

    uploadStream.end(buffer);
  });
};

/**
 * Delete a file from Cloudinary by public_id.
 * @param {string} publicId - The Cloudinary public_id
 * @returns {Promise}
 */
export const deleteFromCloudinary = async (publicId) => {
  // Try all resource types since we may not know which one it was uploaded as
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    if (result.result === 'ok') return result;

    // If not found as image, try raw
    const rawResult = await cloudinary.uploader.destroy(publicId, { resource_type: 'raw' });
    if (rawResult.result === 'ok') return rawResult;

    // Try video
    const videoResult = await cloudinary.uploader.destroy(publicId, { resource_type: 'video' });
    return videoResult;
  } catch (error) {
    throw error;
  }
};

export default cloudinary;
