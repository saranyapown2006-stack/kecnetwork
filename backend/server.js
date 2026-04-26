require('dotenv').config();
const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { Server } = require('socket.io');

// Connect to database
connectDB();

const server = http.createServer(app);

// Setup Socket.io
const io = new Server(server, {
  cors: {
    origin: '*', // Adjust for production
    methods: ['GET', 'POST'],
  },
});

const Message = require('./models/Message');
const Conversation = require('./models/Conversation');

// Store active users: { userId: socketId }
const activeUsers = new Map();

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // User logs in / connects
  socket.on('addUser', (userId) => {
    activeUsers.set(userId, socket.id);
    // Automatically join a personal room based on userId for reliable 1-on-1 routing
    socket.join(userId.toString());
    io.emit('getUsers', Array.from(activeUsers.keys()));
  });

  // Join a specific conversation room (for groups)
  socket.on('joinRoom', (conversationId) => {
    socket.join(conversationId.toString());
  });

  // Send and receive message
  socket.on('sendMessage', async ({ senderId, receiverId, conversationId, content, isGroup }) => {
    try {
      // Save message to DB
      const newMessage = await Message.create({
        conversationId,
        senderId,
        content
      });

      // Populate sender info immediately for the UI
      await newMessage.populate('senderId', 'name profilePicture department');

      // Update last message in conversation
      await Conversation.findByIdAndUpdate(conversationId, { lastMessage: newMessage._id });

      if (isGroup) {
        // Emit to everyone in the room (including sender, but sender UI can ignore its own emit)
        io.to(conversationId.toString()).emit('getMessage', newMessage);
      } else {
        // Emit to specific receiver's personal room
        io.to(receiverId.toString()).emit('getMessage', newMessage);
        // Emit back to sender's personal room just in case they have multiple tabs open
        io.to(senderId.toString()).emit('getMessage', newMessage);
      }
    } catch (error) {
      console.error(error);
    }
  });

  // Notifications
  socket.on('sendNotification', ({ senderId, receiverId, type, entityId }) => {
    const receiverSocketId = activeUsers.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('getNotification', {
        senderId,
        type,
        entityId
      });
    }
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    activeUsers.forEach((value, key) => {
      if (value === socket.id) {
        activeUsers.delete(key);
      }
    });
    io.emit('getUsers', Array.from(activeUsers.keys()));
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
