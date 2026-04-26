const express = require('express');
const {
  uploadNote,
  getNotes,
  toggleNoteLike,
  downloadNote,
  getLeaderboard,
  addComment,
  updateNote,
  deleteNote
} = require('../controllers/noteController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.use(protect);

router.post('/', uploadNote);
router.get('/', getNotes);
router.get('/leaderboard', getLeaderboard);
router.post('/:id/like', toggleNoteLike);
router.post('/:id/comment', addComment);
router.post('/:id/download', downloadNote);
router.put('/:id', updateNote);
router.delete('/:id', deleteNote);

module.exports = router;
