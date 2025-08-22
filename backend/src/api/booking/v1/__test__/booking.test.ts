// import request from 'supertest';
// import app from '../../../../app'; // your Express app
// import Booking from '../../../../models/bookings';
// import Room from '../../../../models/room';
// import User from '../../../../models/users';
// new

// src/api/booking/v1/__test__/booking.controller.test.ts
import { Request, Response,NextFunction} from 'express';
import { createBooking, getBookingById, getAllBookings, updateBooking, deleteBooking } from '../booking.controller';
import Booking from '../../../../models/bookings';
import Room from '../../../../models/room';
import User from '../../../../models/users';

// Mock all models
jest.mock('../../../../models/bookings');
jest.mock('../../../../models/room');
jest.mock('../../../../models/users');

const mockRequest = (body: any = {}, params: any = {}, query: any = {}, user: any = null) => ({
  body,
  params,
  query,
  user: user ? { id: user } : undefined
});

const mockResponse = () => {
  const res: Partial<Response> = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('Booking Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // CREATE BOOKING TESTS
  describe('createBooking', () => {
    test('✅ should create booking successfully', async () => {
      const req = mockRequest(
        { 
          roomId: 'room1', 
          title: 'Meeting', 
          startTime: new Date('2024-01-01T10:00:00Z'), 
          endTime: new Date('2024-01-01T11:00:00Z'), 
          attendees: ['user2@example.com'] 
        },
        {},
        {},
        'user1'
      );
      const res = mockResponse();

      (Room.findById as jest.Mock).mockResolvedValue({ _id: 'room1', name: 'Conference Room' });
      (User.findById as jest.Mock).mockResolvedValue({ _id: 'user1', name: 'John Doe' });
      (Booking.findOne as jest.Mock).mockResolvedValue(null);
      
      const mockSave = jest.fn().mockResolvedValue({
        _id: 'booking1',
        roomId: 'room1',
        userId: 'user1',
        title: 'Meeting',
        startTime: new Date('2024-01-01T10:00:00Z'),
        endTime: new Date('2024-01-01T11:00:00Z'),
        attendees: ['user2@example.com']
      });
      (Booking as any).mockImplementation(() => ({
        save: mockSave
      }));

      await createBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Booking created successfully'
      }));
    });

    test('❌ should return 401 if user not authenticated', async () => {
      const req = mockRequest({ roomId: 'room1' });
      const res = mockResponse();

      await createBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Unauthorized: User not found in token'
      }));
    });

    test('❌ should return 404 if room not found', async () => {
      const req = mockRequest({ roomId: 'invalid-room' }, {}, {}, 'user1');
      const res = mockResponse();

      (Room.findById as jest.Mock).mockResolvedValue(null);

      await createBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Room not found'
      }));
    });

    test('❌ should return 404 if user not found', async () => {
      const req = mockRequest({ roomId: 'room1' }, {}, {}, 'invalid-user');
      const res = mockResponse();

      (Room.findById as jest.Mock).mockResolvedValue({ _id: 'room1' });
      (User.findById as jest.Mock).mockResolvedValue(null);

      await createBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'User not found'
      }));
    });

    test('❌ should return 409 if time conflict exists', async () => {
      const req = mockRequest(
        { 
          roomId: 'room1', 
          title: 'Meeting', 
          startTime: new Date('2024-01-01T10:00:00Z'), 
          endTime: new Date('2024-01-01T11:00:00Z') 
        },
        {},
        {},
        'user1'
      );
      const res = mockResponse();

      (Room.findById as jest.Mock).mockResolvedValue({ _id: 'room1' });
      (User.findById as jest.Mock).mockResolvedValue({ _id: 'user1' });
      (Booking.findOne as jest.Mock).mockResolvedValue({
        title: 'Existing Meeting',
        startTime: new Date('2024-01-01T10:30:00Z'),
        endTime: new Date('2024-01-01T11:30:00Z')
      });

      await createBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Room is already booked during the requested time'
      }));
    });

    test('❌ should handle server errors', async () => {
      const req = mockRequest({ roomId: 'room1' }, {}, {}, 'user1');
      const res = mockResponse();

      (Room.findById as jest.Mock).mockRejectedValue(new Error('Database error'));

      await createBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Failed to create booking'
      }));
    });
  });

  // GET BOOKING BY ID TESTS
  describe('getBookingById', () => {
    test('✅ should get booking by id successfully', async () => {
      const req = mockRequest({}, { id: 'booking1' });
      const res = mockResponse();

      const mockBooking = {
        _id: 'booking1',
        title: 'Meeting',
        roomId: { _id: 'room1', name: 'Conference Room' },
        userId: { _id: 'user1', name: 'John Doe' }
      };

      (Booking.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockBooking)
      });

      await getBookingById(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Booking fetched successfully',
        data: mockBooking
      }));
    });

    test('❌ should return 404 if booking not found', async () => {
      const req = mockRequest({}, { id: 'invalid-booking' });
      const res = mockResponse();

      (Booking.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(null)
      });

      await getBookingById(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Booking not found'
      }));
    });

    test('❌ should handle server errors for getBookingById', async () => {
      const req = mockRequest({}, { id: 'booking1' });
      const res = mockResponse();

      (Booking.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockRejectedValue(new Error('Database error'))
      });

      await getBookingById(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Failed to fetch booking'
      }));
    });
  });

  // GET ALL BOOKINGS TESTS
  describe('getAllBookings', () => {
    test('✅ should get all bookings without filters', async () => {
      const req = mockRequest({}, {}, {});
      const res = mockResponse();

      const mockBookings = [
        { _id: 'booking1', title: 'Meeting 1' },
        { _id: 'booking2', title: 'Meeting 2' }
      ];

      (Booking.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockBookings)
      });

      (Booking.countDocuments as jest.Mock).mockResolvedValue(2);

      await getAllBookings(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Bookings fetched successfully',
        data: mockBookings
      }));
    });

    test('✅ should filter by employee', async () => {
      const req = mockRequest({}, {}, { employee: 'user1' });
      const res = mockResponse();

      await getAllBookings(req as any, res as any);

      expect(Booking.find).toHaveBeenCalledWith(expect.objectContaining({
        userId: 'user1'
      }));
    });

    test('✅ should filter by room', async () => {
      const req = mockRequest({}, {}, { room: 'room1' });
      const res = mockResponse();

      await getAllBookings(req as any, res as any);

      expect(Booking.find).toHaveBeenCalledWith(expect.objectContaining({
        roomId: 'room1'
      }));
    });

    test('✅ should filter by date', async () => {
      const testDate = '2024-01-01';
      const req = mockRequest({}, {}, { date: testDate });
      const res = mockResponse();

      await getAllBookings(req as any, res as any);

      expect(Booking.find).toHaveBeenCalledWith(expect.objectContaining({
        startTime: expect.any(Object)
      }));
    });

    test('✅ should filter by booking_status', async () => {
      const req = mockRequest({}, {}, { booking_status: 'confirmed' });
      const res = mockResponse();

      await getAllBookings(req as any, res as any);

      expect(Booking.find).toHaveBeenCalledWith(expect.objectContaining({
        status: 'confirmed'
      }));
    });

    test('✅ should handle pagination', async () => {
      const req = mockRequest({}, {}, { page: '2', limit: '5' });
      const res = mockResponse();

      await getAllBookings(req as any, res as any);

      expect(Booking.find().skip).toHaveBeenCalledWith(5);
      expect(Booking.find().limit).toHaveBeenCalledWith(5);
    });

    test('❌ should handle server errors for getAllBookings', async () => {
      const req = mockRequest({}, {}, {});
      const res = mockResponse();

      (Booking.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockRejectedValue(new Error('Database error'))
      });

      await getAllBookings(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Failed to fetch bookings'
      }));
    });
  });

  // UPDATE BOOKING TESTS
  describe('updateBooking', () => {
    test('✅ should update booking successfully', async () => {
      const req = mockRequest(
        { 
          roomId: 'room2', 
          title: 'Updated Meeting', 
          startTime: new Date('2024-01-01T12:00:00Z'), 
          endTime: new Date('2024-01-01T13:00:00Z') 
        },
        { id: 'booking1' },
        {},
        'user1'
      );
      const res = mockResponse();

      (Room.findById as jest.Mock).mockResolvedValue({ _id: 'room2' });
      
      const mockUpdatedBooking = {
        _id: 'booking1',
        roomId: 'room2',
        userId: 'user1',
        title: 'Updated Meeting',
        startTime: new Date('2024-01-01T12:00:00Z'),
        endTime: new Date('2024-01-01T13:00:00Z')
      };

      (Booking.findByIdAndUpdate as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockUpdatedBooking)
      });

      await updateBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Booking updated successfully',
        data: mockUpdatedBooking
      }));
    });

    test('❌ should return 401 if user not authenticated for update', async () => {
      const req = mockRequest({}, { id: 'booking1' });
      const res = mockResponse();

      await updateBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(401);
    });

    test('❌ should return 404 if room not found during update', async () => {
      const req = mockRequest({ roomId: 'invalid-room' }, { id: 'booking1' }, {}, 'user1');
      const res = mockResponse();

      (Room.findById as jest.Mock).mockResolvedValue(null);

      await updateBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    test('❌ should return 404 if booking not found for update', async () => {
      const req = mockRequest({}, { id: 'invalid-booking' }, {}, 'user1');
      const res = mockResponse();

      (Room.findById as jest.Mock).mockResolvedValue({ _id: 'room1' });
      (Booking.findByIdAndUpdate as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(null)
      });

      await updateBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    test('❌ should handle server errors for updateBooking', async () => {
      const req = mockRequest({}, { id: 'booking1' }, {}, 'user1');
      const res = mockResponse();

      (Room.findById as jest.Mock).mockRejectedValue(new Error('Database error'));

      await updateBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  // DELETE BOOKING TESTS
  describe('deleteBooking', () => {
    test('✅ should delete booking successfully', async () => {
      const req = mockRequest({}, { id: 'booking1' });
      const res = mockResponse();

      (Booking.findByIdAndDelete as jest.Mock).mockResolvedValue({
        _id: 'booking1',
        title: 'Meeting'
      });

      await deleteBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Booking deleted successfully'
      }));
    });

    test('❌ should return 404 if booking not found for deletion', async () => {
      const req = mockRequest({}, { id: 'invalid-booking' });
      const res = mockResponse();

      (Booking.findByIdAndDelete as jest.Mock).mockResolvedValue(null);

      await deleteBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Booking not found'
      }));
    });

    test('❌ should handle server errors for deleteBooking', async () => {
      const req = mockRequest({}, { id: 'booking1' });
      const res = mockResponse();

      (Booking.findByIdAndDelete as jest.Mock).mockRejectedValue(new Error('Database error'));

      await deleteBooking(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Failed to delete booking'
      }));
    });
  });
});
// new
// src/api/booking/v1/__test__/booking.test.ts
import request from 'supertest';
import express from 'express';
import bookingRoutes from '../booking.route';
import { createBookingg, getBookingg } from '../booking.service';
import { authMiddleware } from '../../../../middlewares/auth.middleware';

// Mock the service and models
jest.mock('../booking.service');
jest.mock('../../../../models/bookings');
jest.mock('../../../../middlewares/auth.middleware');

const app = express();
app.use(express.json());
app.use('/bookings', bookingRoutes);

// Mock auth middleware to add user to request
(authMiddleware as jest.Mock).mockImplementation((req: any, res: any, next: any) => {
  req.user = { id: 'user123' };
  next();
});

describe('Booking API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ROUTE TESTS
  describe('POST /bookings/booking', () => {
    test('✅ should create booking successfully', async () => {
      const bookingData = {
        roomId: 'room123',
        title: 'Team Meeting',
        startTime: '2024-01-01T10:00:00Z',
        endTime: '2024-01-01T11:00:00Z',
        attendees: ['user1@example.com']
      };

      const mockBooking = {
        _id: 'booking123',
        ...bookingData,
        userId: 'user123'
      };

      (createBookingg as jest.Mock).mockResolvedValue(mockBooking);

      const response = await request(app)
        .post('/bookings/booking')
        .send(bookingData);

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        message: 'Booking created successfully',
        data: mockBooking
      });
    });

    test('❌ should return 500 if service throws error', async () => {
      const bookingData = {
        roomId: 'room123',
        title: 'Team Meeting',
        startTime: '2024-01-01T10:00:00Z',
        endTime: '2024-01-01T11:00:00Z'
      };

      (createBookingg as jest.Mock).mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .post('/bookings/booking')
        .send(bookingData);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe('Failed to create booking');
    });
  });

  describe('GET /bookings', () => {
    test('✅ should get all bookings successfully', async () => {
      const mockBookings = [
        {
          _id: 'booking1',
          title: 'Meeting 1',
          roomId: 'room1',
          userId: 'user1'
        },
        {
          _id: 'booking2',
          title: 'Meeting 2',
          roomId: 'room2',
          userId: 'user2'
        }
      ];

      (Booking.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockBookings)
      });

      (Booking.countDocuments as jest.Mock).mockResolvedValue(2);

      const response = await request(app).get('/bookings');

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Bookings fetched successfully');
      expect(response.body.data).toHaveLength(2);
    });

    test('✅ should filter bookings by employee', async () => {
      (Booking.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });

      (Booking.countDocuments as jest.Mock).mockResolvedValue(0);

      const response = await request(app)
        .get('/bookings')
        .query({ employee: 'user123' });

      expect(response.status).toBe(200);
    });

    test('✅ should filter bookings by room', async () => {
      (Booking.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });

      const response = await request(app)
        .get('/bookings')
        .query({ room: 'room123' });

      expect(response.status).toBe(200);
    });

    test('✅ should filter bookings by date', async () => {
      (Booking.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });

      const response = await request(app)
        .get('/bookings')
        .query({ date: '2024-01-01' });

      expect(response.status).toBe(200);
    });

    test('✅ should handle pagination', async () => {
      (Booking.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });

      (Booking.countDocuments as jest.Mock).mockResolvedValue(0);

      const response = await request(app)
        .get('/bookings')
        .query({ page: '2', limit: '10' });

      expect(response.status).toBe(200);
    });

    test('❌ should return 500 if getAllBookings fails', async () => {
      (Booking.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockRejectedValue(new Error('Database error'))
      });

      const response = await request(app).get('/bookings');

      expect(response.status).toBe(500);
    });
  });

  describe('GET /bookings/:id', () => {
    test('✅ should get booking by ID successfully', async () => {
      const mockBooking = {
        _id: 'booking123',
        title: 'Team Meeting',
        roomId: { _id: 'room123', name: 'Conference Room' },
        userId: { _id: 'user123', name: 'John Doe' }
      };

      (Booking.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockBooking)
      });

      const response = await request(app).get('/bookings/booking123');

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Booking fetched successfully');
      expect(response.body.data).toEqual(mockBooking);
    });

    test('❌ should return 404 if booking not found', async () => {
      (Booking.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(null)
      });

      const response = await request(app).get('/bookings/nonexistent');

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Booking not found');
    });

    test('❌ should return 500 if getBookingById fails', async () => {
      (Booking.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockRejectedValue(new Error('Database error'))
      });

      const response = await request(app).get('/bookings/booking123');

      expect(response.status).toBe(500);
    });
  });

  describe('PUT /bookings/:id', () => {
    test('✅ should update booking successfully', async () => {
      const updateData = {
        title: 'Updated Meeting',
        startTime: '2024-01-01T12:00:00Z',
        endTime: '2024-01-01T13:00:00Z'
      };

      const mockUpdatedBooking = {
        _id: 'booking123',
        ...updateData,
        roomId: { _id: 'room123', name: 'Conference Room' },
        userId: { _id: 'user123', name: 'John Doe' }
      };

      (Booking.findByIdAndUpdate as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockUpdatedBooking)
      });

      const response = await request(app)
        .put('/bookings/booking123')
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Booking updated successfully');
    });

    test('❌ should return 404 if booking to update not found', async () => {
      const updateData = {
        title: 'Updated Meeting'
      };

      (Booking.findByIdAndUpdate as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(null)
      });

      const response = await request(app)
        .put('/bookings/nonexistent')
        .send(updateData);

      expect(response.status).toBe(404);
    });

    test('❌ should return 500 if updateBooking fails', async () => {
      const updateData = {
        title: 'Updated Meeting'
      };

      (Booking.findByIdAndUpdate as jest.Mock).mockReturnValue({
        populate: jest.fn().mockRejectedValue(new Error('Database error'))
      });

      const response = await request(app)
        .put('/bookings/booking123')
        .send(updateData);

      expect(response.status).toBe(500);
    });
  });

  describe('DELETE /bookings/:id', () => {
    test('✅ should delete booking successfully', async () => {
      (Booking.findByIdAndDelete as jest.Mock).mockResolvedValue({
        _id: 'booking123',
        title: 'Team Meeting'
      });

      const response = await request(app).delete('/bookings/booking123');

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Booking deleted successfully');
    });

    test('❌ should return 404 if booking to delete not found', async () => {
      (Booking.findByIdAndDelete as jest.Mock).mockResolvedValue(null);

      const response = await request(app).delete('/bookings/nonexistent');

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Booking not found');
    });

    test('❌ should return 500 if deleteBooking fails', async () => {
      (Booking.findByIdAndDelete as jest.Mock).mockRejectedValue(new Error('Database error'));

      const response = await request(app).delete('/bookings/booking123');

      expect(response.status).toBe(500);
    });
  });

  // SERVICE TESTS
  describe('Booking Service', () => {
    describe('createBooking', () => {
      test('✅ should create booking in service layer', async () => {
        const bookingData = {
          userId: 'user123',
          roomId: 'room123',
          date: '2024-01-01'
        };

        const mockBooking = {
          _id: 'booking123',
          ...bookingData
        };

        (Booking as any).mockImplementation(() => ({
          save: jest.fn().mockResolvedValue(mockBooking)
        }));

        const result = await createBookingg(bookingData);

        expect(result).toEqual(mockBooking);
        expect(Booking).toHaveBeenCalledWith(bookingData);
      });

      test('❌ should throw error if save fails', async () => {
        const bookingData = {
          userId: 'user123',
          roomId: 'room123',
          date: '2024-01-01'
        };

        (Booking as any).mockImplementation(() => ({
          save: jest.fn().mockRejectedValue(new Error('Save failed'))
        }));

        await expect(createBookingg(bookingData)).rejects.toThrow('Save failed');
      });
    });

    describe('getBooking', () => {
      test('✅ should get booking by ID from service', async () => {
        const mockBooking = {
          _id: 'booking123',
          title: 'Team Meeting'
        };

        (Booking.findById as jest.Mock).mockResolvedValue(mockBooking);

        const result = await getBookingg('booking123');

        expect(result).toEqual(mockBooking);
        expect(Booking.findById).toHaveBeenCalledWith('booking123');
      });

      test('✅ should return null if booking not found in service', async () => {
        (Booking.findById as jest.Mock).mockResolvedValue(null);

        const result = await getBookingg('nonexistent');

        expect(result).toBeNull();
      });

      test('❌ should throw error if findById fails', async () => {
        (Booking.findById as jest.Mock).mockRejectedValue(new Error('Find failed'));

        await expect(getBookingg('booking123')).rejects.toThrow('Find failed');
      });
    });
  });

  // EDGE CASE TESTS
  describe('Edge Cases', () => {
    test('✅ should handle empty attendees array', async () => {
      const bookingData = {
        roomId: 'room123',
        title: 'Meeting',
        startTime: '2024-01-01T10:00:00Z',
        endTime: '2024-01-01T11:00:00Z',
        attendees: []
      };

      (createBookingg as jest.Mock).mockResolvedValue({
        _id: 'booking123',
        ...bookingData,
        userId: 'user123'
      });

      const response = await request(app)
        .post('/bookings/booking')
        .send(bookingData);

      expect(response.status).toBe(201);
    });

    test('✅ should handle missing optional fields', async () => {
      const bookingData = {
        roomId: 'room123',
        title: 'Meeting',
        startTime: '2024-01-01T10:00:00Z',
        endTime: '2024-01-01T11:00:00Z'
        // attendees is optional
      };

      (createBookingg as jest.Mock).mockResolvedValue({
        _id: 'booking123',
        ...bookingData,
        userId: 'user123',
        attendees: []
      });

      const response = await request(app)
        .post('/bookings/booking')
        .send(bookingData);

      expect(response.status).toBe(201);
    });

    test('✅ should handle different date formats', async () => {
      (Booking.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });

      const response = await request(app)
        .get('/bookings')
        .query({ date: '2024-12-25' });

      expect(response.status).toBe(200);
    });
  });
});
// validate file
// src/api/booking/v1/__test__/booking.validation.test.ts
import { validateCreateBooking } from '../booking.validation';


describe('Booking Validation', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let responseObject: any;

  beforeEach(() => {
    mockRequest = {
      body: {}
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockImplementation((result) => {
        responseObject = result;
        return mockResponse;
      })
    };
    mockNext = jest.fn();
    responseObject = {};
  });

  test('should validate correct booking data', () => {
    mockRequest.body = {
      roomId: 'room123',
      date: new Date(Date.now() + 86400000).toISOString() // tomorrow
    };

    validateCreateBooking(mockRequest as Request, mockResponse as Response, mockNext);

    expect(mockNext).toHaveBeenCalled();
    expect(mockResponse.status).not.toHaveBeenCalled();
  });

  test('should reject missing roomId', () => {
    mockRequest.body = {
      date: new Date(Date.now() + 86400000).toISOString()
    };

    validateCreateBooking(mockRequest as Request, mockResponse as Response, mockNext);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(responseObject.error).toBe('Validation failed');
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('should reject past dates', () => {
    mockRequest.body = {
      roomId: 'room123',
      date: new Date(Date.now() - 86400000).toISOString() // yesterday
    };

    validateCreateBooking(mockRequest as Request, mockResponse as Response, mockNext);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('should reject invalid date format', () => {
    mockRequest.body = {
      roomId: 'room123',
      date: 'not-a-date'
    };

    validateCreateBooking(mockRequest as Request, mockResponse as Response, mockNext);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('should allow additional fields', () => {
    mockRequest.body = {
      roomId: 'room123',
      date: new Date(Date.now() + 86400000).toISOString(),
      title: 'Extra Field',
      description: 'This should be allowed'
    };

    validateCreateBooking(mockRequest as Request, mockResponse as Response, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });
});
