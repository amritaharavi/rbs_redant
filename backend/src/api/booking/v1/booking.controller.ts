import { Request, Response } from 'express';
import Booking from '../../../models/bookings';
import Room from '../../../models/room';
import User from '../../../models/users';

// Extend Request type to include user
interface AuthRequest extends Request {
  user?: { id: string }; // from JWT middleware
}

// 🆕 Create a booking using roomId + user token
export const createBooking = async (req: AuthRequest, res: Response) => {
  try {
    console.log("entered contoller")
    console.log('BODY:', req.body);

    const { roomId, title, startTime, endTime, attendees } = req.body;

    // ✅ Ensure user is authenticated
    if (!req.user?.id) {
      return res.status(401).json({ message: 'Unauthorized: User not found in token' });
    }

    const userId = req.user.id;

    // ✅ Validate Room exists
    const roomExists = await Room.findById(roomId);
    if (!roomExists) {
      return res.status(404).json({ message: 'Room not found' });
    }


    // ✅ Validate User exists
    const userExists = await User.findById(userId);
    if (!userExists) {
      return res.status(404).json({ message: 'User not found' });
    }

    // ✅ Prevent overlap bookings
    const overlap = await Booking.findOne({
      roomId,
      $or: [
        { startTime: { $lt: endTime }, endTime: { $gt: startTime } }
      ]
    });

    if (overlap) {
      return res.status(409).json({
        message: 'Room is already booked during the requested time',
        conflictWith: {
          title: overlap.title,
          startTime: overlap.startTime,
          endTime: overlap.endTime
        }
      });
    }

    const newBooking = new Booking({
      roomId,
      userId,
      title,
      startTime,
      endTime,
      attendees
    });

    await newBooking.save();

    res.status(201).json({
      message: 'Booking created successfully',
      data: newBooking,
    });
  } catch (err) {
    res.status(500).json({
      message: 'Failed to create booking',
      error: err instanceof Error ? err.message : err,
    });
  }
};


// 📥 Get a booking by ID
export const getBookingById = async (req: Request, res: Response) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('roomId')
      .populate('userId');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    res.status(200).json({
      message: 'Booking fetched successfully',
      data: booking,
    });
  } catch (err) {
    res.status(500).json({
      message: 'Failed to fetch booking',
      error: err instanceof Error ? err.message : err,
    });
  }
};

// 📥 Get all bookings with optional filters
export const getAllBookings = async (req: Request, res: Response) => {
  try {
    const { employee, room, date,booking_status, page = 1, limit = 10, sort = 'createdAt' } = req.query;

    // Build filters dynamically
    const filter: any = {};

    if (employee) {
      filter.userId = employee;
    }
    if (room) {
      filter.roomId = room;
    }
    if (date) {
      // filter bookings for the given date (assuming startTime is stored in ISO)
      const startOfDay = new Date(date as string);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(date as string);
      endOfDay.setHours(23, 59, 59, 999);

      filter.startTime = { $gte: startOfDay, $lte: endOfDay };
    }
    if (booking_status) {
    filter.status = booking_status; // e.g., "confirmed" or "cancelled"
    }

    // Pagination setup
    const skip = (Number(page) - 1) * Number(limit);

    const bookings = await Booking.find(filter)
      .populate('roomId')
      .populate('userId')
      .sort({ [sort as string]: 1 }) // ascending by default
      .skip(skip)
      .limit(Number(limit));

    const total = await Booking.countDocuments(filter);

    res.status(200).json({
      message: 'Bookings fetched successfully',
      data: bookings,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (err) {
    res.status(500).json({
      message: 'Failed to fetch bookings',
      error: err instanceof Error ? err.message : err,
    });
  }
};
// 🔄 Update a booking
export const updateBooking = async (req: AuthRequest, res: Response) => {
  try {
    const { roomId, title, startTime, endTime, attendees } = req.body;

    // ✅ Ensure user is authenticated
    if (!req.user?.id) {
      return res.status(401).json({ message: 'Unauthorized: User not found in token' });
    }

    const userId = req.user.id;

    // ✅ Validate Room if updating
    if (roomId) {
      const roomExists = await Room.findById(roomId);
      if (!roomExists) {
        return res.status(404).json({ message: 'Room not found' });
      }
    }

    const updatedBooking = await Booking.findByIdAndUpdate(
      req.params.id,
      { roomId, userId, title, startTime, endTime, attendees },
      { new: true, runValidators: true }
    )
      .populate('roomId')
      .populate('userId');

    if (!updatedBooking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    res.status(200).json({
      message: 'Booking updated successfully',
      data: updatedBooking,
    });
  } catch (err) {
    res.status(500).json({
      message: 'Failed to update booking',
      error: err instanceof Error ? err.message : err,
    });
  }
};

// ❌ Delete a booking
export const deleteBooking = async (req: Request, res: Response) => {
  try {
    const deletedBooking = await Booking.findByIdAndDelete(req.params.id);

    if (!deletedBooking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    res.status(200).json({ message: 'Booking deleted successfully' });
  } catch (err) {
    res.status(500).json({
      message: 'Failed to delete booking',
      error: err instanceof Error ? err.message : err,
    });
  }
};
