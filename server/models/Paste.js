import mongoose from 'mongoose';

const pasteSchema = new mongoose.Schema({
  slug: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  content: {
    type: String,
    required: true,
  },
  language: {
    type: String,
    default: 'plaintext',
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
  password: {
    type: String,
    default: null,
  },
  viewCount: {
    type: Number,
    default: 0,
  },
});

// TTL index — MongoDB auto-deletes documents when expiresAt is reached
pasteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Paste = mongoose.model('Paste', pasteSchema);

export default Paste;
