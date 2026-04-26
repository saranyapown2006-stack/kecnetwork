const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

// @desc    Get user conversations
// @route   GET /api/chat/conversations
// @access  Private
exports.getConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: { $in: [req.user.id] }
    })
      .populate('participants', 'name profilePicture department role')
      .populate('lastMessage')
      .sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      data: conversations
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get messages for a conversation
// @route   GET /api/chat/:conversationId/messages
// @access  Private
exports.getMessages = async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    if (!conversation.participants.includes(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Not authorized to view these messages' });
    }

    const messages = await Message.find({ conversationId: req.params.conversationId })
      .populate('senderId', 'name profilePicture')
      .sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      data: messages
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create a new conversation (or return existing 1-on-1)
// @route   POST /api/chat/conversations
// @access  Private
exports.createConversation = async (req, res, next) => {
  try {
    const { receiverId } = req.body;

    // Check if 1-on-1 conversation already exists
    let conversation = await Conversation.findOne({
      isGroup: false,
      participants: { $all: [req.user.id, receiverId] }
    });

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user.id, receiverId]
      });
    }

    res.status(200).json({
      success: true,
      data: conversation
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Initialize and join default groups (Department & College Level)
// @route   POST /api/chat/groups/init
// @access  Private
exports.initGroups = async (req, res, next) => {
  try {
    const user = req.user;
    
    // 1. College Level Group
    let collegeGroup = await Conversation.findOne({ isGroup: true, groupName: 'Kongu General Chat' });
    if (!collegeGroup) {
      collegeGroup = await Conversation.create({
        isGroup: true,
        groupName: 'Kongu General Chat',
        participants: [user.id]
      });
    } else if (!collegeGroup.participants.includes(user.id)) {
      collegeGroup.participants.push(user.id);
      await collegeGroup.save();
    }

    // 2. Department Level Group
    let deptGroup = null;
    if (user.department) {
      const deptGroupName = `${user.department} Department`;
      deptGroup = await Conversation.findOne({ isGroup: true, groupName: deptGroupName });
      if (!deptGroup) {
        deptGroup = await Conversation.create({
          isGroup: true,
          groupName: deptGroupName,
          participants: [user.id]
        });
      } else if (!deptGroup.participants.includes(user.id)) {
        deptGroup.participants.push(user.id);
        await deptGroup.save();
      }
    }

    res.status(200).json({
      success: true,
      message: 'Joined default groups successfully'
    });
  } catch (err) {
    next(err);
  }
};
