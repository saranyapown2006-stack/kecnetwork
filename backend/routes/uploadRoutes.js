const express = require('express');
const router = express.Router();
const upload = require('../middlewares/upload');
const { protect } = require('../middlewares/auth');

// @route   POST /api/upload
// @desc    Upload file to Cloudinary and return URL
// @access  Private
router.post('/', protect, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Please upload a file' });
  }

  res.status(200).json({
    success: true,
    fileUrl: req.file.path,
    message: 'File uploaded successfully'
  });
});

module.exports = router;
