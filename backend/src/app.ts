
//new
import './config/db';

import express from 'express';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bookingRoutes from './api/booking/v1/booking.route';
import roomRoutes from './api/rooms/v1/rooms.route';
import userRoutes from './api/user/v1/user.route';
import authRoutes from "./api/user/v1/user.route"; // adjust if needed

dotenv.config();
const app = express();
app.use(express.json());


// app.use('/api/v1/bookings', bookingRoutes);
app.use('/api/bookings/v1', bookingRoutes);
// app.use('/api/v1/rooms', roomRoutes);
app.use('/api/rooms/v1', roomRoutes);
// app.use('/api/v1/users', userRoutes);
app.use('/api/users/v1', userRoutes);
// email login

app.use('/api/email',userRoutes)
app.use("/auth", authRoutes);
app.get('/', (_, res) => res.send('Room Management API is running'));

mongoose.connect(process.env.MONGO_URI || '')
  .then(() => {
    app.listen(process.env.PORT || 3000, () => {
      console.log('hi',process.env.MONGO_URI);
      console.log('Server running on port', process.env.PORT || 3000);
    });
  })
  .catch(err => console.error('DB connection error:', err));


  export default app;









