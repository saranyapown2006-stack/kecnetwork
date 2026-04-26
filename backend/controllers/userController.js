const User = require('../models/User');

// @desc    Get user profile
// @route   GET /api/users/profile/:id
// @access  Private
exports.getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('followers', 'name profilePicture department')
      .populate('following', 'name profilePicture department');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update own profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const fieldsToUpdate = {
      name: req.body.name,
      bio: req.body.bio,
      profilePicture: req.body.profilePicture, // URL from cloudinary uploaded in frontend
      skills: req.body.skills,
      company: req.body.company,
      jobRole: req.body.jobRole,
      linkedIn: req.body.linkedIn,
      experience: req.body.experience
    };

    // Remove undefined fields
    Object.keys(fieldsToUpdate).forEach(key => fieldsToUpdate[key] === undefined && delete fieldsToUpdate[key]);

    const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Follow / Unfollow user
// @route   POST /api/users/:id/follow
// @access  Private
exports.toggleFollow = async (req, res, next) => {
  try {
    const userToFollow = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user.id);

    if (!userToFollow) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (req.params.id === req.user.id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot follow yourself' });
    }

    const isFollowing = currentUser.following.includes(req.params.id);

    if (isFollowing) {
      // Unfollow
      await User.findByIdAndUpdate(req.user.id, { $pull: { following: req.params.id } });
      await User.findByIdAndUpdate(req.params.id, { $pull: { followers: req.user.id } });
    } else {
      // Follow
      await User.findByIdAndUpdate(req.user.id, { $push: { following: req.params.id } });
      await User.findByIdAndUpdate(req.params.id, { $push: { followers: req.user.id } });
    }

    res.status(200).json({
      success: true,
      message: isFollowing ? 'Unfollowed successfully' : 'Followed successfully'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get Alumni list with filters
// @route   GET /api/users/alumni
// @access  Private
exports.getAlumni = async (req, res, next) => {
  try {
    let query = { role: 'Alumni', isVerified: true };

    // Filtering
    if (req.query.graduationYear) query.graduationYear = req.query.graduationYear;
    if (req.query.department) query.department = req.query.department;
    if (req.query.company) query.company = new RegExp(req.query.company, 'i');
    if (req.query.skills) {
      const skillsArray = req.query.skills.split(',');
      query.skills = { $in: skillsArray };
    }

    const alumni = await User.find(query).select('-password');

    res.status(200).json({
      success: true,
      count: alumni.length,
      data: alumni
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all users (for search/chat)
// @route   GET /api/users
// @access  Private
exports.getAllUsers = async (req, res, next) => {
  try {
    const keyword = req.query.search
      ? {
          name: {
            $regex: req.query.search,
            $options: 'i',
          },
        }
      : {};

    const users = await User.find({ ...keyword, _id: { $ne: req.user.id } })
      .select('-password')
      .limit(50);

    res.status(200).json({
      success: true,
      data: users
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Send Follow Request
// @route   POST /api/users/:id/follow-request
// @access  Private
exports.sendFollowRequest = async (req, res, next) => {
  try {
    const userToFollow = await User.findById(req.params.id);

    if (!userToFollow) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (req.params.id === req.user.id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot send a request to yourself' });
    }

    if (userToFollow.followers.includes(req.user.id)) {
      return res.status(400).json({ success: false, message: 'Already following this user' });
    }

    if (userToFollow.friendRequests.includes(req.user.id)) {
      return res.status(400).json({ success: false, message: 'Request already sent' });
    }

    await User.findByIdAndUpdate(req.params.id, { $push: { friendRequests: req.user.id } });

    res.status(200).json({ success: true, message: 'Follow request sent' });
  } catch (err) {
    next(err);
  }
};

// @desc    Accept Follow Request
// @route   POST /api/users/:id/accept-request
// @access  Private
exports.acceptFollowRequest = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user.id);
    const requesterId = req.params.id;

    if (!currentUser.friendRequests.includes(requesterId)) {
      return res.status(404).json({ success: false, message: 'No request found from this user' });
    }

    // Remove from requests, add to followers
    await User.findByIdAndUpdate(req.user.id, {
      $pull: { friendRequests: requesterId },
      $push: { followers: requesterId }
    });

    // Add to their following
    await User.findByIdAndUpdate(requesterId, {
      $push: { following: req.user.id }
    });

    res.status(200).json({ success: true, message: 'Request accepted' });
  } catch (err) {
    next(err);
  }
};

// @desc    Reject Follow Request
// @route   POST /api/users/:id/reject-request
// @access  Private
exports.rejectFollowRequest = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user.id);
    const requesterId = req.params.id;

    if (!currentUser.friendRequests.includes(requesterId)) {
      return res.status(404).json({ success: false, message: 'No request found from this user' });
    }

    await User.findByIdAndUpdate(req.user.id, {
      $pull: { friendRequests: requesterId }
    });

    res.status(200).json({ success: true, message: 'Request rejected' });
  } catch (err) {
    next(err);
  }
};
