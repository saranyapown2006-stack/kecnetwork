const express = require('express');
const { register, login, approveUser, getMe } = require('../controllers/authController');
const { protect, authorize } = require('../middlewares/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);

// Admin route to approve faculty and alumni
router.put('/approve/:id', protect, authorize('Admin'), approveUser);

// Get current user details securely
router.get('/me', protect, getMe);

module.exports = router;
