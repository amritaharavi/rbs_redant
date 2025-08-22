// src/__test__/app.test.ts
import express from 'express';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bookingRoutes from '../api/booking/v1/booking.route';
import roomRoutes from '../api/rooms/v1/rooms.route';
import userRoutes from '../api/user/v1/user.route';
// import app from '../app';
//
// Mock all dependencies
jest.mock('express');
jest.mock('dotenv');
jest.mock('mongoose');
jest.mock('../api/booking/v1/booking.route');
jest.mock('../api/rooms/v1/rooms.route');
jest.mock('../api/user/v1/user.route');
jest.mock('../config/db');

describe('App Configuration', () => {
  const originalEnv = process.env;
  const originalConsole = { ...console };
  let mockApp: any;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    
    // Mock console methods
    console.log = jest.fn();
    console.error = jest.fn();
    
    // Mock express app
    mockApp = {
      use: jest.fn().mockReturnThis(),
      get: jest.fn().mockReturnThis(),
      listen: jest.fn().mockImplementation((port, callback) => {
        callback?.();
        return { on: jest.fn() };
      })
    };
    (express as unknown as jest.Mock).mockReturnValue(mockApp);
  });

  afterAll(() => {
    process.env = originalEnv;
    console.log = originalConsole.log;
    console.error = originalConsole.error;
  });

  test('✅ should create express app', () => {
    require('../app');
    expect(express).toHaveBeenCalled();
  });

  test('✅ should configure dotenv', () => {
    require('../app');
    expect(dotenv.config).toHaveBeenCalled();
  });

  test('✅ should use express.json middleware', () => {
    require('../app');
    expect(mockApp.use).toHaveBeenCalledWith(express.json());
  });

  test('✅ should register booking routes', () => {
    require('../app');
    expect(mockApp.use).toHaveBeenCalledWith('/api/bookings/v1', bookingRoutes);
  });

  test('✅ should register room routes', () => {
    require('../app');
    expect(mockApp.use).toHaveBeenCalledWith('/api/rooms/v1', roomRoutes);
  });

  test('✅ should register user routes', () => {
    require('../app');
    expect(mockApp.use).toHaveBeenCalledWith('/api/users/v1', userRoutes);
  });

  test('✅ should register auth routes', () => {
    require('../app');
    expect(mockApp.use).toHaveBeenCalledWith('/auth', userRoutes);
  });

  test('✅ should register email routes', () => {
    require('../app');
    expect(mockApp.use).toHaveBeenCalledWith('/api/email', userRoutes);
  });

  test('✅ should have root route', () => {
    require('../app');
    expect(mockApp.get).toHaveBeenCalledWith('/', expect.any(Function));
  });

  test('✅ root route should return correct message', () => {
    const mockResponse = {
      send: jest.fn()
    };
    
    require('../app');
    
    // Get the root route handler
    const rootHandler = mockApp.get.mock.calls.find((call: any[]) => call[0] === '/')[1];
    rootHandler(null, mockResponse);
    
    expect(mockResponse.send).toHaveBeenCalledWith('Room Management API is running');
  });

  test('✅ should connect to MongoDB and start server on success', async () => {
    process.env.MONGO_URI = 'mongodb://test:27017/testdb';
    process.env.PORT = '3001';
    
    (mongoose.connect as jest.Mock).mockResolvedValue(undefined);

    require('../app');

    // Wait for mongoose connection promise
    await new Promise(process.nextTick);

    expect(mongoose.connect).toHaveBeenCalledWith('mongodb://test:27017/testdb');
    expect(mockApp.listen).toHaveBeenCalledWith(3001, expect.any(Function));
    expect(console.log).toHaveBeenCalledWith('hi', 'mongodb://test:27017/testdb');
    expect(console.log).toHaveBeenCalledWith('Server running on port', 3001);
  });

  test('✅ should use default port when PORT env is not set', async () => {
    delete process.env.PORT;
    
    (mongoose.connect as jest.Mock).mockResolvedValue(undefined);

    require('../app');
    await new Promise(process.nextTick);

    expect(mockApp.listen).toHaveBeenCalledWith(3000, expect.any(Function));
  });

  test('✅ should use default MongoDB URI when MONGO_URI env is not set', async () => {
    delete process.env.MONGO_URI;
    
    (mongoose.connect as jest.Mock).mockResolvedValue(undefined);

    require('../app');
    await new Promise(process.nextTick);

    expect(mongoose.connect).toHaveBeenCalledWith('');
  });

  test('❌ should handle MongoDB connection errors', async () => {
    const mockError = new Error('Connection failed');
    
    (mongoose.connect as jest.Mock).mockRejectedValue(mockError);

    require('../app');
    await new Promise(process.nextTick);

    expect(console.error).toHaveBeenCalledWith('DB connection error:', mockError);
    expect(mockApp.listen).not.toHaveBeenCalled();
  });

  test('✅ should handle empty string environment variables', async () => {
    process.env.MONGO_URI = '';
    process.env.PORT = '';
    
    (mongoose.connect as jest.Mock).mockResolvedValue(undefined);

    require('../app');
    await new Promise(process.nextTick);

    expect(mongoose.connect).toHaveBeenCalledWith('');
    expect(mockApp.listen).toHaveBeenCalledWith(3000, expect.any(Function));
  });

  test('✅ should handle numeric port strings', async () => {
    process.env.PORT = '8080';
    
    (mongoose.connect as jest.Mock).mockResolvedValue(undefined);

    require('../app');
    await new Promise(process.nextTick);

    expect(mockApp.listen).toHaveBeenCalledWith(8080, expect.any(Function));
  });

  test('✅ should export app as default', () => {
    const exportedApp = require('../app').default;
    expect(exportedApp).toBeDefined();
  });

  test('✅ should handle multiple route registrations correctly', () => {
    require('../app');
    
    // Check that userRoutes is registered multiple times with different paths
    const userRouteCalls = mockApp.use.mock.calls.filter((call: any[]) => 
      call[1] === userRoutes
    );
    
    expect(userRouteCalls).toHaveLength(3); // /api/users/v1, /api/email, /auth
    expect(userRouteCalls[0][0]).toBe('/api/users/v1');
    expect(userRouteCalls[1][0]).toBe('/api/email');
    expect(userRouteCalls[2][0]).toBe('/auth');
  });

  test('✅ should maintain middleware order', () => {
    require('../app');
    
    // Check that express.json is called first
    const firstUseCall = mockApp.use.mock.calls[0];
    expect(firstUseCall[0]).toBe(express.json());
  });
});

// Additional tests for server startup scenarios
describe('Server Startup Scenarios', () => {
  let mockAppInstance: any;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    
    mockAppInstance = {
      use: jest.fn().mockReturnThis(),
      get: jest.fn().mockReturnThis(),
      listen: jest.fn().mockReturnThis()
    };
    (express as unknown as jest.Mock).mockReturnValue(mockAppInstance);
  });

  test('✅ should not start server if MongoDB connection fails', async () => {
    const mockError = new Error('Authentication failed');
    (mongoose.connect as jest.Mock).mockRejectedValue(mockError);

    require('../app');
    await new Promise(process.nextTick);

    expect(mockAppInstance.listen).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith('DB connection error:', mockError);
  });

  test('✅ should handle server listen errors', async () => {
    (mongoose.connect as jest.Mock).mockResolvedValue(undefined);
    
    const listenError = new Error('Port already in use');
    mockAppInstance.listen.mockImplementation((port: number, callback: Function) => {
      callback();
      return {
        on: jest.fn().mockImplementation((event, handler) => {
          if (event === 'error') {
            handler(listenError);
          }
        })
      };
    });

    require('../app');
    await new Promise(process.nextTick);

    // Should still call listen even if there might be errors
    expect(mockAppInstance.listen).toHaveBeenCalled();
  });

  test('✅ should handle different environment configurations', async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGO_URI = 'mongodb://test-db:27017/test';
    process.env.PORT = '4000';

    (mongoose.connect as jest.Mock).mockResolvedValue(undefined);

    require('../app');
    await new Promise(process.nextTick);

    expect(mongoose.connect).toHaveBeenCalledWith('mongodb://test-db:27017/test');
    expect(mockAppInstance.listen).toHaveBeenCalledWith(4000, expect.any(Function));
  });
});

// Test for route response handling
describe('Route Response Handling', () => {
  test('✅ root route handler should work correctly', () => {
    const { default: app } = require('../app');
    
    // Find the root route handler
    const rootRoute = app.get.mock.calls.find((call: any[]) => call[0] === '/');
    expect(rootRoute).toBeDefined();
    
    const mockResponse = {
      send: jest.fn()
    };
    
    // Call the route handler
    rootRoute[1]({}, mockResponse);
    
    expect(mockResponse.send).toHaveBeenCalledWith('Room Management API is running');
  });
});

// Test for module structure
describe('Module Structure', () => {
  test('✅ should import database configuration', () => {
    const dbImportSpy = jest.requireActual('../config/db');
    expect(dbImportSpy).toBeDefined();
    expect(dbImportSpy.connectDB).toBeDefined();
  });

  test('✅ should have all required route imports', () => {
    const appModule = require('../app');
    expect(appModule).toBeDefined();
    expect(appModule.default).toBeDefined();
  });
});

// Edge case tests
import mockAppInstance from '../app';
describe('Edge Cases', () => {
  test('✅ should handle very high port numbers', async () => {
    process.env.PORT = '65535';
    (mongoose.connect as jest.Mock).mockResolvedValue(undefined);

    require('../app');
    await new Promise(process.nextTick);

    expect(mockAppInstance.listen).toHaveBeenCalledWith(65535, expect.any(Function));
  });

  test('✅ should handle complex MongoDB connection strings', async () => {
    process.env.MONGO_URI = 'mongodb+srv://user:pass@cluster.example.com/db?retryWrites=true&w=majority';
    (mongoose.connect as jest.Mock).mockResolvedValue(undefined);

    require('../app');
    await new Promise(process.nextTick);

    expect(mongoose.connect).toHaveBeenCalledWith('mongodb+srv://user:pass@cluster.example.com/db?retryWrites=true&w=majority');
  });

  test('✅ should handle empty environment variables gracefully', async () => {
    process.env.MONGO_URI = '';
    process.env.PORT = '';
    (mongoose.connect as jest.Mock).mockResolvedValue(undefined);

    require('../app');
    await new Promise(process.nextTick);

    expect(mongoose.connect).toHaveBeenCalledWith('');
    expect(mockAppInstance.listen).toHaveBeenCalledWith(3000, expect.any(Function));
  });
});

// Test for error scenarios
describe('Error Scenarios', () => {
  test('❌ should handle mongoose connection errors without crashing', async () => {
    const error = new Error('Network timeout');
    (mongoose.connect as jest.Mock).mockRejectedValue(error);

    // This should not throw an uncaught exception
    expect(() => {
      require('../app');
    }).not.toThrow();

    await new Promise(process.nextTick);
    expect(console.error).toHaveBeenCalledWith('DB connection error:', error);
  });

  test('✅ should continue running if console.log fails', async () => {
    (mongoose.connect as jest.Mock).mockResolvedValue(undefined);
    console.log = jest.fn().mockImplementation(() => {
      throw new Error('Console log failed');
    });

    // Should not crash the application
    expect(() => {
      require('../app');
    }).not.toThrow();

    await new Promise(process.nextTick);
  });
});