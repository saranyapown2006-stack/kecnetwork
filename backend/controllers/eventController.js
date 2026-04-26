const Event = require('../models/Event');

// @desc    Create an Event
// @route   POST /api/events
// @access  Private (Admin/Faculty/Alumni)
exports.createEvent = async (req, res, next) => {
  try {
    req.body.organizer = req.user.id;

    const event = await Event.create(req.body);

    res.status(201).json({
      success: true,
      data: event
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all events
// @route   GET /api/events
// @access  Private
exports.getEvents = async (req, res, next) => {
  try {
    let query = {};

    // Filtering
    if (req.query.department) query.department = req.query.department;
    if (req.query.eventType) query.eventType = req.query.eventType;
    if (req.query.status) query.status = req.query.status;
    if (req.query.tags) {
      query.tags = { $in: req.query.tags.split(',') };
    }
    if (req.query.date === 'upcoming') {
      query.date = { $gte: new Date() };
    }

    // Text search
    if (req.query.search) {
      query.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    // Sorting (Popular or Upcoming)
    let sortObj = { date: 1 };
    if (req.query.sort === 'popular') {
      // Mongoose can't directly sort by array length easily in basic find, 
      // but we will handle this in frontend, or return all and let frontend sort.
      // For backend optimization we just sort by date.
    }

    const events = await Event.find(query)
      .populate('organizer', 'name role department')
      .sort(sortObj);

    res.status(200).json({
      success: true,
      count: events.length,
      data: events
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Register for an Event
// @route   POST /api/events/:id/register
// @access  Private
exports.registerEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    if (event.status !== 'upcoming') {
      return res.status(400).json({ success: false, message: 'Registration is closed for this event' });
    }

    // Check capacity
    if (event.registeredUsers.length >= event.capacity) {
      return res.status(400).json({ success: false, message: 'Event is full' });
    }

    // Check if already registered
    if (event.registeredUsers.includes(req.user.id)) {
      return res.status(400).json({ success: false, message: 'You are already registered for this event' });
    }

    await Event.findByIdAndUpdate(req.params.id, { $addToSet: { registeredUsers: req.user.id } });

    res.status(200).json({
      success: true,
      message: 'Successfully registered for event'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get user's registered events
// @route   GET /api/events/my-registrations
// @access  Private
exports.getMyEvents = async (req, res, next) => {
  try {
    const events = await Event.find({ registeredUsers: req.user.id })
      .populate('organizer', 'name role department')
      .sort({ date: 1 });

    res.status(200).json({
      success: true,
      count: events.length,
      data: events
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update an Event
// @route   PUT /api/events/:id
// @access  Private (Admin)
exports.updateEvent = async (req, res, next) => {
  try {
    let event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      data: event
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete an Event
// @route   DELETE /api/events/:id
// @access  Private (Admin)
exports.deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    await event.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Event deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};
