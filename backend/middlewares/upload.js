const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

// Configure storage for Cloudinary
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'campusconnect_uploads',
    resource_type: 'auto'
  }
});

const upload = multer({ storage: storage });

module.exports = upload;
