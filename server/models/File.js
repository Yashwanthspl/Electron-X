import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
  slug: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  cloudinaryUrl: {
    type: String,
    default: '',
  },
  publicId: {
    type: String,
    default: '',
  },
  originalName: {
    type: String,
    default: '',
  },
  mimeType: {
    type: String,
  },
  fileSize: {
    type: Number,
  },
  password: {
    type: String,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  expiresAt: {
    type: Date,
    default: null,
  },
  burnAfterRead: {
    type: Boolean,
    default: false,
  },
  burned: {
    type: Boolean,
    default: false,
  },
  downloadCount: {
    type: Number,
    default: 0,
  },
});

// TTL index — MongoDB auto-deletes documents when expiresAt is reached
fileSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const File = mongoose.model('File', fileSchema);

export default File;
