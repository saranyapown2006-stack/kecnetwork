const Note = require('../models/Note');
const User = require('../models/User');

// @desc    Upload Note
// @route   POST /api/notes
// @access  Private
exports.uploadNote = async (req, res, next) => {
  try {
    const { title, subject, department, semester, fileUrl } = req.body;

    const note = await Note.create({
      title,
      subject,
      department,
      semester,
      fileUrl,
      uploadedBy: req.user.id
    });

    res.status(201).json({
      success: true,
      data: note
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update Note
// @route   PUT /api/notes/:id
// @access  Private
exports.updateNote = async (req, res, next) => {
  try {
    let note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    if (note.uploadedBy.toString() !== req.user.id && req.user.role !== 'Admin') {
      return res.status(401).json({ success: false, message: 'Not authorized to update this note' });
    }

    note = await Note.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('uploadedBy', 'name profilePicture');

    res.status(200).json({ success: true, data: note });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete Note
// @route   DELETE /api/notes/:id
// @access  Private
exports.deleteNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    if (note.uploadedBy.toString() !== req.user.id && req.user.role !== 'Admin') {
      return res.status(401).json({ success: false, message: 'Not authorized to delete this note' });
    }

    await note.deleteOne();

    res.status(200).json({ success: true, message: 'Note removed' });
  } catch (err) {
    next(err);
  }
};

// @desc    Get Notes (with filters)
// @route   GET /api/notes
// @access  Private
exports.getNotes = async (req, res, next) => {
  try {
    let query = {};

    if (req.query.department) query.department = req.query.department;
    if (req.query.semester) query.semester = req.query.semester;
    if (req.query.subject) query.subject = new RegExp(req.query.subject, 'i');
    
    // Text search using regex
    if (req.query.search) {
      query.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { subject: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const notes = await Note.find(query)
      .populate('uploadedBy', 'name profilePicture')
      .populate('comments.user', 'name profilePicture'); // populate commenters

    // Advanced Sorting
    if (req.query.sort === 'trending') {
      notes.sort((a, b) => (b.likes.length + b.downloads) - (a.likes.length + a.downloads));
    } else if (req.query.sort === 'downloads') {
      notes.sort((a, b) => b.downloads - a.downloads);
    } else {
      // Default: newest first
      notes.sort((a, b) => b.createdAt - a.createdAt);
    }

    res.status(200).json({
      success: true,
      count: notes.length,
      data: notes
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Like / Unlike Note
// @route   POST /api/notes/:id/like
// @access  Private
exports.toggleNoteLike = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    const isLiked = note.likes.includes(req.user.id);

    if (isLiked) {
      note.likes.pull(req.user.id);
    } else {
      note.likes.push(req.user.id);
    }

    await note.save();

    res.status(200).json({
      success: true,
      message: isLiked ? 'Note unliked' : 'Note liked'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Download Note (Increment counter)
// @route   POST /api/notes/:id/download
// @access  Private
exports.downloadNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    note.downloads += 1;
    await note.save();

    res.status(200).json({
      success: true,
      data: note.fileUrl
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Add Comment to Note
// @route   POST /api/notes/:id/comment
// @access  Private
exports.addComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ success: false, message: 'Please add comment text' });
    }

    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    const newComment = {
      user: req.user.id,
      text,
      date: Date.now()
    };

    note.comments.push(newComment);
    await note.save();

    // Re-fetch to populate user
    const updatedNote = await Note.findById(req.params.id)
      .populate('uploadedBy', 'name profilePicture')
      .populate('comments.user', 'name profilePicture');

    res.status(200).json({
      success: true,
      data: updatedNote
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get Top Contributors (Gamification Leaderboard)
// @route   GET /api/notes/leaderboard
// @access  Private
exports.getLeaderboard = async (req, res, next) => {
  try {
    const leaderboard = await Note.aggregate([
      {
        $group: {
          _id: '$uploadedBy',
          totalNotes: { $sum: 1 },
          totalLikes: { $sum: { $size: '$likes' } },
          totalDownloads: { $sum: '$downloads' }
        }
      },
      {
        $sort: { totalLikes: -1, totalNotes: -1 } // Sort by likes then notes
      },
      { $limit: 10 }
    ]);

    // Populate user details manually since aggregate returns ObjectIds
    const populatedLeaderboard = await User.populate(leaderboard, {
      path: '_id',
      select: 'name profilePicture department role'
    });

    res.status(200).json({
      success: true,
      data: populatedLeaderboard.map(item => ({
        user: item._id,
        totalNotes: item.totalNotes,
        totalLikes: item.totalLikes,
        totalDownloads: item.totalDownloads,
        // Simple star system logic based on totalLikes and totalNotes
        stars: calculateStars(item.totalNotes, item.totalLikes)
      }))
    });
  } catch (err) {
    next(err);
  }
};

function calculateStars(notes, likes) {
  const score = (notes * 2) + likes;
  if (score > 50) return '⭐⭐⭐⭐ Elite Contributor';
  if (score > 20) return '⭐⭐⭐ Top Contributor';
  if (score > 5) return '⭐⭐ Active Contributor';
  return '⭐ Beginner';
}
