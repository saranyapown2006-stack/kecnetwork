const express = require('express');
const {
  getUserProfile,
  updateProfile,
  toggleFollow,
  getAlumni,
  getAllUsers,
  sendFollowRequest,
  acceptFollowRequest,
  rejectFollowRequest
} = require('../controllers/userController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

// All user routes are protected
router.use(protect);

router.get('/', getAllUsers);
router.get('/alumni', getAlumni);
router.get('/profile/:id', getUserProfile);
router.put('/profile', updateProfile);
router.post('/:id/follow', toggleFollow);
router.post('/:id/follow-request', sendFollowRequest);
router.post('/:id/accept-request', acceptFollowRequest);
router.post('/:id/reject-request', rejectFollowRequest);

module.exports = router;
