const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name']
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email'
    ]
  },
  password: {
    type: String,
    required: [true, 'Please add a password'],
    minlength: 6,
    select: false // Do not return password by default
  },
  role: {
    type: String,
    enum: ['Admin', 'Student', 'Faculty', 'Alumni'],
    required: true
  },
  profilePicture: {
    type: String,
    default: 'no-photo.jpg'
  },
  bio: {
    type: String,
    maxlength: [500, 'Bio can not be more than 500 characters']
  },
  department: {
    type: String,
    required: [true, 'Please specify your department']
  },
  skills: {
    type: [String],
    default: []
  },
  // Role specific fields
  year: { // Student specific
    type: Number
  },
  graduationYear: { // Alumni specific
    type: Number
  },
  company: { // Alumni specific
    type: String
  },
  jobRole: { // Alumni specific
    type: String
  },
  experience: { // Alumni specific
    type: Number // in years
  },
  linkedIn: { // Alumni specific
    type: String
  },

  isVerified: { // For Faculty and Alumni
    type: Boolean,
    default: function () {
      // Students and Admins are implicitly verified (students verified by email domain in controller)
      return this.role === 'Student' || this.role === 'Admin';
    }
  },

  // Social Graph
  followers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  following: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  friendRequests: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  savedPosts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Encrypt password using bcrypt
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Create indexes for optimization
userSchema.index({ role: 1 });
userSchema.index({ department: 1 });
userSchema.index({ graduationYear: 1 });

module.exports = mongoose.model('User', userSchema);
