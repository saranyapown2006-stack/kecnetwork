const express = require('express');
const {
  createEvent,
  getEvents,
  registerEvent,
  updateEvent,
  deleteEvent,
  getMyEvents
} = require('../controllers/eventController');
const { protect, authorize } = require('../middlewares/auth');

const router = express.Router();

router.use(protect);

router.get('/', getEvents);
router.get('/my-registrations', getMyEvents);

// Students Only
router.post('/:id/register', authorize('Student'), registerEvent);

// Admins Only
router.post('/', authorize('Admin'), createEvent);
router.put('/:id', authorize('Admin'), updateEvent);
router.delete('/:id', authorize('Admin'), deleteEvent);

module.exports = router;
