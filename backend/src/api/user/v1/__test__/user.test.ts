// src/api/user/v1/__test__/user.test.ts
import request from 'supertest';
import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import userRoutes from '../user.route';
import { createUser, getAllUsers, getUserById, updateUser, deleteUser, login, logout, updatePassword } from '../user.controller';
import { UserSchema } from '../user.validation';
import User from '../../../../models/users';
import { authMiddleware, adminOnly } from '../../../../middlewares/auth.middleware';
import { sendDefaultPasswordEmail } from '../../../../utils/email';

// Mock all dependencies
jest.mock('bcrypt');
jest.mock('jsonwebtoken');
jest.mock('nodemailer');
jest.mock('../../../../models/users');
jest.mock('../../../../middlewares/auth.middleware');
jest.mock('../../../../utils/email');

const app = express();
app.use(express.json());
app.use('/api/users', userRoutes);

// Mock auth middleware
(authMiddleware as jest.Mock).mockImplementation((req: any, res: any, next: any) => {
  req.user = { id: 'admin123', role: 'admin' };
  next();
});

(adminOnly as jest.Mock).mockImplementation((req: any, res: any, next: any) => {
  if (req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ error: 'Access denied. Admin only.' });
  }
});

describe('User API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = 'test-secret';
  });

  // CREATE USER TESTS
  describe('POST /api/users/user', () => {
    test('✅ should create user successfully', async () => {
      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        role: 'employee'
      };

      const mockUser = {
        _id: 'user123',
        ...userData,
        password: 'hashedPassword',
        toObject: () => ({ ...userData, _id: 'user123', password: undefined })
      };

      (User.findOne as jest.Mock).mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword');
      (User as any).mockImplementation(() => ({
        save: jest.fn().mockResolvedValue(mockUser)
      }));
      (sendDefaultPasswordEmail as jest.Mock).mockResolvedValue(true);

      const response = await request(app)
        .post('/api/users/user')
        .send(userData);

      expect(response.status).toBe(201);
      expect(response.body.message).toBe('User created successfully, default password sent to email');
    });

    test('❌ should return 400 for validation error', async () => {
      const invalidData = {
        name: 'J', // too short
        email: 'invalid-email',
        password: 'short',
        role: 'invalid-role'
      };

      const response = await request(app)
        .post('/api/users/user')
        .send(invalidData);

      expect(response.status).toBe(400);
    });

    test('❌ should return 400 for existing email', async () => {
      const userData = {
        name: 'John Doe',
        email: 'existing@example.com',
        password: 'password123',
        role: 'employee'
      };

      (User.findOne as jest.Mock).mockResolvedValue({ email: 'existing@example.com' });

      const response = await request(app)
        .post('/api/users/user')
        .send(userData);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('User with this email already exists');
    });

    test('❌ should return 500 on server error', async () => {
      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        role: 'employee'
      };

      (User.findOne as jest.Mock).mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .post('/api/users/user')
        .send(userData);

      expect(response.status).toBe(500);
    });
  });

  // LOGIN TESTS
  describe('POST /api/users/login', () => {
    test('✅ should login successfully', async () => {
      const loginData = {
        email: 'john@example.com',
        password: 'password123'
      };

      const mockUser = {
        _id: 'user123',
        email: 'john@example.com',
        password: 'hashedPassword',
        role: 'employee',
        toObject: () => ({ _id: 'user123', email: 'john@example.com', role: 'employee' })
      };

      (User.findOne as jest.Mock).mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (jwt.sign as jest.Mock).mockReturnValue('mock-token');

      const response = await request(app)
        .post('/api/users/login')
        .send(loginData);

      expect(response.status).toBe(200);
      expect(response.body.token).toBe('mock-token');
    });

    test('❌ should return 400 for invalid email', async () => {
      const loginData = {
        email: 'nonexistent@example.com',
        password: 'password123'
      };

      (User.findOne as jest.Mock).mockResolvedValue(null);

      const response = await request(app)
        .post('/api/users/login')
        .send(loginData);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid email');
    });

    test('❌ should return 400 for invalid password', async () => {
      const loginData = {
        email: 'john@example.com',
        password: 'wrongpassword'
      };

      const mockUser = {
        _id: 'user123',
        email: 'john@example.com',
        password: 'hashedPassword',
        role: 'employee'
      };

      (User.findOne as jest.Mock).mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const response = await request(app)
        .post('/api/users/login')
        .send(loginData);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid password');
    });

    test('❌ should return 500 for missing JWT secret', async () => {
      delete process.env.JWT_SECRET;
      
      const loginData = {
        email: 'john@example.com',
        password: 'password123'
      };

      const mockUser = {
        _id: 'user123',
        email: 'john@example.com',
        password: 'hashedPassword',
        role: 'employee'
      };

      (User.findOne as jest.Mock).mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const response = await request(app)
        .post('/api/users/login')
        .send(loginData);

      expect(response.status).toBe(500);
    });
  });

  // GET ALL USERS TESTS
  describe('GET /api/users/users', () => {
    test('✅ should get all users successfully', async () => {
      const mockUsers = [
        { _id: 'user1', name: 'John Doe', email: 'john@example.com', role: 'employee' },
        { _id: 'user2', name: 'Jane Smith', email: 'jane@example.com', role: 'admin' }
      ];

      (User.find as jest.Mock).mockResolvedValue(mockUsers);

      const response = await request(app).get('/api/users/users');

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
    });

    test('❌ should return 500 on server error', async () => {
      (User.find as jest.Mock).mockRejectedValue(new Error('Database error'));

      const response = await request(app).get('/api/users/users');

      expect(response.status).toBe(500);
    });
  });

  // GET USER BY ID TESTS
  describe('GET /api/users/:id', () => {
    test('✅ should get user by ID successfully', async () => {
      const mockUser = {
        _id: 'user123',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'employee'
      };

      (User.findById as jest.Mock).mockResolvedValue(mockUser);

      const response = await request(app).get('/api/users/user123');

      expect(response.status).toBe(200);
      expect(response.body._id).toBe('user123');
    });

    test('❌ should return 404 for non-existent user', async () => {
      (User.findById as jest.Mock).mockResolvedValue(null);

      const response = await request(app).get('/api/users/nonexistent');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('User not found');
    });

    test('❌ should return 500 on server error', async () => {
      (User.findById as jest.Mock).mockRejectedValue(new Error('Database error'));

      const response = await request(app).get('/api/users/user123');

      expect(response.status).toBe(500);
    });
  });

  // UPDATE USER TESTS
  describe('PUT /api/users/:id', () => {
    test('✅ should update user successfully', async () => {
      const updateData = {
        name: 'John Updated',
        email: 'john.updated@example.com',
        password: 'newpassword123',
        role: 'admin'
      };

      const mockUpdatedUser = {
        _id: 'user123',
        ...updateData
      };

      (User.findByIdAndUpdate as jest.Mock).mockResolvedValue(mockUpdatedUser);

      const response = await request(app)
        .put('/api/users/user123')
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('User updated successfully');
    });

    test('❌ should return 400 for validation error', async () => {
      const invalidData = {
        name: 'J', // too short
        email: 'invalid-email'
      };

      const response = await request(app)
        .put('/api/users/user123')
        .send(invalidData);

      expect(response.status).toBe(400);
    });

    test('❌ should return 404 for non-existent user', async () => {
      const updateData = {
        name: 'John Updated',
        email: 'john.updated@example.com',
        password: 'newpassword123',
        role: 'admin'
      };

      (User.findByIdAndUpdate as jest.Mock).mockResolvedValue(null);

      const response = await request(app)
        .put('/api/users/nonexistent')
        .send(updateData);

      expect(response.status).toBe(404);
    });
  });

  // DELETE USER TESTS
  describe('DELETE /api/users/:id', () => {
    test('✅ should delete user successfully', async () => {
      (User.findByIdAndDelete as jest.Mock).mockResolvedValue({
        _id: 'user123',
        name: 'John Doe'
      });

      const response = await request(app).delete('/api/users/user123');

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('User deleted successfully');
    });

    test('❌ should return 404 for non-existent user', async () => {
      (User.findByIdAndDelete as jest.Mock).mockResolvedValue(null);

      const response = await request(app).delete('/api/users/nonexistent');

      expect(response.status).toBe(404);
    });

    test('❌ should return 500 on server error', async () => {
      (User.findByIdAndDelete as jest.Mock).mockRejectedValue(new Error('Database error'));

      const response = await request(app).delete('/api/users/user123');

      expect(response.status).toBe(500);
    });
  });

  // UPDATE PASSWORD TESTS
  describe('POST /api/users/update-password', () => {
    test('✅ should update password successfully', async () => {
      const passwordData = {
        email: 'john@example.com',
        oldPassword: 'oldpassword123',
        newPassword: 'newpassword123'
      };

      const mockUser = {
        _id: 'user123',
        email: 'john@example.com',
        password: 'hashedOldPassword',
        save: jest.fn().mockResolvedValue(true)
      };

      (User.findOne as jest.Mock).mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedNewPassword');

      const response = await request(app)
        .post('/api/users/update-password')
        .send(passwordData);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Password updated successfully');
    });

    test('❌ should return 400 for missing fields', async () => {
      const incompleteData = {
        email: 'john@example.com',
        oldPassword: 'oldpassword123'
        // missing newPassword
      };

      const response = await request(app)
        .post('/api/users/update-password')
        .send(incompleteData);

      expect(response.status).toBe(400);
    });

    test('❌ should return 404 for non-existent user', async () => {
      const passwordData = {
        email: 'nonexistent@example.com',
        oldPassword: 'oldpassword123',
        newPassword: 'newpassword123'
      };

      (User.findOne as jest.Mock).mockResolvedValue(null);

      const response = await request(app)
        .post('/api/users/update-password')
        .send(passwordData);

      expect(response.status).toBe(404);
    });

    test('❌ should return 400 for incorrect old password', async () => {
      const passwordData = {
        email: 'john@example.com',
        oldPassword: 'wrongpassword',
        newPassword: 'newpassword123'
      };

      const mockUser = {
        _id: 'user123',
        email: 'john@example.com',
        password: 'hashedPassword'
      };

      (User.findOne as jest.Mock).mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const response = await request(app)
        .post('/api/users/update-password')
        .send(passwordData);

      expect(response.status).toBe(400);
    });
  });

  // LOGOUT TESTS
  describe('POST /api/users/logout', () => {
    test('✅ should logout successfully', async () => {
      const response = await request(app).post('/api/users/logout');

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Logged out successfully');
    });
  });

  // VALIDATION TESTS
  describe('User Validation', () => {
    test('✅ should validate correct user data', () => {
      const validData = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        role: 'employee'
      };

      const { error } = UserSchema.validate(validData);
      expect(error).toBeUndefined();
    });

    test('❌ should reject invalid email', () => {
      const invalidData = {
        name: 'John Doe',
        email: 'invalid-email',
        password: 'password123',
        role: 'employee'
      };

      const { error } = UserSchema.validate(invalidData);
      expect(error).toBeDefined();
      expect(error?.details[0].message).toContain('valid email address');
    });

    test('❌ should reject short password', () => {
      const invalidData = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'short',
        role: 'employee'
      };

      const { error } = UserSchema.validate(invalidData);
      expect(error).toBeDefined();
      expect(error?.details[0].message).toContain('at least 6 characters');
    });

    test('❌ should reject invalid role', () => {
      const invalidData = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        role: 'invalid-role'
      };

      const { error } = UserSchema.validate(invalidData);
      expect(error).toBeDefined();
      expect(error?.details[0].message).toContain('admin or employee');
    });
  });

  // EDGE CASE TESTS
  describe('Edge Cases', () => {
    test('✅ should handle empty user list', async () => {
      (User.find as jest.Mock).mockResolvedValue([]);

      const response = await request(app).get('/api/users/users');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    test('✅ should handle special characters in names', async () => {
      const userData = {
        name: 'John-Doe Smith Jr.',
        email: 'john@example.com',
        password: 'password123',
        role: 'employee'
      };

      const { error } = UserSchema.validate(userData);
      expect(error).toBeUndefined();
    });

    test('✅ should handle long but valid inputs', async () => {
      const userData = {
        name: 'A'.repeat(50), // max length
        email: 'test@example.com',
        password: 'p'.repeat(100), // long password
        role: 'admin'
      };

      const { error } = UserSchema.validate(userData);
      expect(error).toBeUndefined();
    });
  });

  // ERROR HANDLING TESTS
  describe('Error Handling', () => {
    test('❌ should handle database connection errors', async () => {
      (User.find as jest.Mock).mockRejectedValue(new Error('Connection timeout'));

      const response = await request(app).get('/api/users/users');

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Failed to fetch users');
    });

    test('❌ should handle bcrypt hashing errors', async () => {
      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        role: 'employee'
      };

      (User.findOne as jest.Mock).mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockRejectedValue(new Error('Hashing failed'));

      const response = await request(app)
        .post('/api/users/user')
        .send(userData);

      expect(response.status).toBe(500);
    });
  });
});
// src/api/user/v1/__test__/user.validation.test.ts


describe('User Validation Schema', () => {
  test('should validate correct user data', () => {
    const validData = {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'password123',
      role: 'employee'
    };

    const { error } = UserSchema.validate(validData);
    expect(error).toBeUndefined();
  });

  test('should reject missing name', () => {
    const invalidData = {
      email: 'john@example.com',
      password: 'password123',
      role: 'employee'
    };

    const { error } = UserSchema.validate(invalidData);
    expect(error).toBeDefined();
    expect(error?.details[0].message).toContain('Name is required');
  });

  // Add more validation-specific tests...
});
// src/utils/__test__/email.test.ts

jest.mock('nodemailer');

describe('Email Utility', () => {
  test('should send default password email', async () => {
    const sendMailMock = jest.fn().mockResolvedValue(true);
    (nodemailer.createTransport as jest.Mock).mockReturnValue({
      sendMail: sendMailMock
    });

    await sendDefaultPasswordEmail('test@example.com', 'John Doe', 'tempPassword123');

    expect(sendMailMock).toHaveBeenCalled();
    expect(sendMailMock.mock.calls[0][0].to).toBe('test@example.com');
  });

  test('should handle email sending errors', async () => {
    const sendMailMock = jest.fn().mockRejectedValue(new Error('SMTP error'));
    (nodemailer.createTransport as jest.Mock).mockReturnValue({
      sendMail: sendMailMock
    });

    await expect(sendDefaultPasswordEmail('test@example.com', 'John Doe', 'tempPassword123'))
      .rejects.toThrow('SMTP error');
  });
});