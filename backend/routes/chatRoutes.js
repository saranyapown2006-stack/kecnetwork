const express = require('express');
const {
  getConversations,
  getMessages,
  createConversation,
  initGroups
} = require('../controllers/chatController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.use(protect);

router.get('/conversations', getConversations);
router.post('/conversations', createConversation);
router.get('/:conversationId/messages', getMessages);
router.post('/groups/init', initGroups);

module.exports = router;
