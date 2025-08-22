// import express from 'express';
// import * as bookingController from './booking.controller';
import { validateCreateBooking } from './booking.validation';

// const router = express.Router();


// router.get('/:id', bookingController.getBooking);

// export default router;
// booking.route.ts
// import * as express from 'express';

// const router = express.Router();

// router.get('/', (req, res) => {
//   res.send('Booking route working!');
// });

// export default router;
// new
import { Router } from 'express';
import {
  createBooking,
  getBookingById,
  getAllBookings,
  updateBooking,
  deleteBooking
} from './booking.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// 🆕 Create a booking
// router.post('/',authMiddleware,validateCreateBooking,createBooking);
router.post('/booking',authMiddleware, createBooking);

// // 📥 Get all users
 router.get('/', getAllBookings);

// // 📥 Get booking by ID
router.get('/:id', getBookingById);

// 🔄 Update booking
router.put('/:id', authMiddleware,updateBooking);

// ❌ Delete booking
router.delete('/:id', deleteBooking);

export default router;



