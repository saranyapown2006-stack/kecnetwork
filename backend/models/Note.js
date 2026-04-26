const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a note title']
  },
  subject: {
    type: String,
    required: [true, 'Please specify the subject']
  },
  department: {
    type: String,
    required: [true, 'Please specify the department']
  },
  semester: {
    type: Number,
    required: [true, 'Please specify the semester']
  },
  fileUrl: {
    type: String,
    required: [true, 'File URL is required']
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  downloads: {
    type: Number,
    default: 0
  },
  comments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    text: {
      type: String,
      required: true
    },
    date: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

// Indexes for filtering and text search
noteSchema.index({ department: 1, semester: 1, subject: 1 });
noteSchema.index({ title: 'text', subject: 'text' });

module.exports = mongoose.model('Note', noteSchema);
