const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');

// @desc    Create a post
// @route   POST /api/posts
// @access  Private
exports.createPost = async (req, res, next) => {
  try {
    const newPost = await Post.create({
      user: req.user.id,
      content: req.body.content,
      media: req.body.media || []
    });

    res.status(201).json({
      success: true,
      data: newPost
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get Feed (Posts from following users + own posts)
// @route   GET /api/posts/feed
// @access  Private
exports.getFeed = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;

    const currentUser = await User.findById(req.user.id);
    
    // Users whose posts we want to see (ourselves + following)
    const feedUserIds = [...currentUser.following, req.user.id];

    const posts = await Post.find({ user: { $in: feedUserIds } })
      .populate('user', 'name profilePicture department')
      .sort({ createdAt: -1 })
      .skip(startIndex)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: posts.length,
      data: posts
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Like / Unlike a post
// @route   POST /api/posts/:id/like
// @access  Private
exports.toggleLike = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const isLiked = post.likes.includes(req.user.id);

    if (isLiked) {
      await Post.findByIdAndUpdate(req.params.id, { $pull: { likes: req.user.id } });
    } else {
      await Post.findByIdAndUpdate(req.params.id, { $addToSet: { likes: req.user.id } });
    }

    res.status(200).json({
      success: true,
      message: isLiked ? 'Post unliked' : 'Post liked'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Add Comment
// @route   POST /api/posts/:id/comment
// @access  Private
exports.addComment = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const comment = await Comment.create({
      post: req.params.id,
      user: req.user.id,
      text: req.body.text
    });

    await Post.findByIdAndUpdate(req.params.id, { $inc: { commentsCount: 1 } });

    await comment.populate('user', 'name profilePicture department');

    res.status(201).json({ success: true, data: comment });
  } catch (err) {
    next(err);
  }
};

// @desc    Get Comments for a post
// @route   GET /api/posts/:id/comments
// @access  Private
exports.getComments = async (req, res, next) => {
  try {
    const comments = await Comment.find({ post: req.params.id })
      .populate('user', 'name profilePicture department')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: comments });
  } catch (err) {
    next(err);
  }
};

// @desc    Save / Unsave Post
// @route   POST /api/posts/:id/save
// @access  Private
exports.toggleSavePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const user = await User.findById(req.user.id);
    const isSaved = user.savedPosts.includes(req.params.id);

    if (isSaved) {
      await User.findByIdAndUpdate(req.user.id, { $pull: { savedPosts: req.params.id } });
    } else {
      await User.findByIdAndUpdate(req.user.id, { $addToSet: { savedPosts: req.params.id } });
    }

    res.status(200).json({
      success: true,
      message: isSaved ? 'Post removed from saved items' : 'Post saved'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Share Post (Increment counter)
// @route   POST /api/posts/:id/share
// @access  Private
exports.sharePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    await Post.findByIdAndUpdate(req.params.id, { $inc: { shares: 1 } });

    res.status(200).json({ success: true, message: 'Post shared' });
  } catch (err) {
    next(err);
  }
};
