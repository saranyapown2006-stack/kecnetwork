const express = require('express');
const {
  createPost,
  getFeed,
  toggleLike,
  addComment,
  getComments,
  toggleSavePost,
  sharePost
} = require('../controllers/postController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.use(protect);

router.post('/', createPost);
router.get('/feed', getFeed);
router.post('/:id/like', toggleLike);
router.post('/:id/comment', addComment);
router.get('/:id/comments', getComments);
router.post('/:id/save', toggleSavePost);
router.post('/:id/share', sharePost);

module.exports = router;
