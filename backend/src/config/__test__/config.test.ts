// src/config/__test__/config.test.ts
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import config from '../config';
import { connectDB } from '../db';

// Mock dependencies
jest.mock('mongoose');
jest.mock('dotenv');

describe('Configuration and Database', () => {
  const originalEnv = process.env;
  const consoleError = console.error;
  const consoleLog = console.log;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    console.error = jest.fn();
    console.log = jest.fn();
  });

  afterAll(() => {
    process.env = originalEnv;
    console.error = consoleError;
    console.log = consoleLog;
  });

  // CONFIG TESTS
  describe('config.ts', () => {
    test('✅ should use default mongoUri when MONGO_URI is not set', () => {
      delete process.env.MONGO_URI;
      
      expect(config.mongoUri).toBe('mongodb://localhost:27017/newdemo');
    });

    test('✅ should use environment variable for mongoUri when set', () => {
      process.env.MONGO_URI = 'mongodb://test:27017/testdb';
      
      // Need to re-import to get updated config
      jest.resetModules();
      const freshConfig = require('../config').default;
      
      expect(freshConfig.mongoUri).toBe('mongodb://test:27017/testdb');
    });

    test('✅ should use default port when PORT is not set', () => {
      delete process.env.PORT;
      
      expect(config.port).toBe(3000);
    });

    test('✅ should use environment variable for port when set', () => {
      process.env.PORT = '8080';
      
      // Need to re-import to get updated config
      jest.resetModules();
      const freshConfig = require('../config').default;
      
      expect(freshConfig.port).toBe(8080);
    });

    test('✅ should handle numeric port from environment', () => {
      process.env.PORT = '4000';
      
      jest.resetModules();
      const freshConfig = require('../config').default;
      
      expect(freshConfig.port).toBe(4000);
      expect(typeof freshConfig.port).toBe('number');
    });

    test('✅ should handle empty string environment variables', () => {
      process.env.MONGO_URI = '';
      process.env.PORT = '';
      
      jest.resetModules();
      const freshConfig = require('../config').default;
      
      expect(freshConfig.mongoUri).toBe('mongodb://localhost:27017/newdemo');
      expect(freshConfig.port).toBe(3000);
    });

    test('✅ config object should be frozen/readonly', () => {
      expect(Object.isFrozen(config)).toBe(true);
      
      // Attempt to modify should fail in strict mode or be ignored
      const attemptModify = () => {
        (config as any).mongoUri = 'new-uri';
      };
      
      test('should throw when modifying config', () => {
  expect(() => attemptModify()).toThrow();
});

test('should have updated mongoUri', () => {
  expect((config as any).mongoUri).toBe('mongodb://localhost:27017/newdemo');
});

  });

  // DATABASE CONNECTION TESTS
  describe('connectDB', () => {
    test('✅ should connect to MongoDB successfully', async () => {
      (mongoose.connect as jest.Mock).mockResolvedValueOnce(undefined);

      await connectDB();

      expect(mongoose.connect).toHaveBeenCalledWith('mongodb://localhost:27017/newdemo');
      expect(console.log).toHaveBeenCalledWith('MongoDB connected');
      expect(console.error).not.toHaveBeenCalled();
    });

    test('✅ should use custom mongoUri from environment', async () => {
      process.env.MONGO_URI = 'mongodb://custom:27017/mydb';
      
      jest.resetModules();
      const { connectDB: freshConnectDB } = require('../db');
      (mongoose.connect as jest.Mock).mockResolvedValueOnce(undefined);

      await freshConnectDB();

      expect(mongoose.connect).toHaveBeenCalledWith('mongodb://custom:27017/mydb');
    });

    test('❌ should handle connection errors and exit process', async () => {
      const mockExit = jest.spyOn(process, 'exit').mockImplementation((() => {}) as any);
      const mockError = new Error('Connection failed');
      
      (mongoose.connect as jest.Mock).mockRejectedValueOnce(mockError);

      await connectDB();

      expect(mongoose.connect).toHaveBeenCalledWith('mongodb://localhost:27017/newdemo');
      expect(console.error).toHaveBeenCalledWith('MongoDB connection error:', mockError);
      expect(mockExit).toHaveBeenCalledWith(1);
      
      mockExit.mockRestore();
    });

    test('❌ should handle specific MongoDB connection errors', async () => {
      const mockExit = jest.spyOn(process, 'exit').mockImplementation((() => {}) as any);
      const mongoError = new Error('MongoNetworkError: failed to connect to server');
      
      (mongoose.connect as jest.Mock).mockRejectedValueOnce(mongoError);

      await connectDB();

      expect(console.error).toHaveBeenCalledWith('MongoDB connection error:', mongoError);
      expect(mockExit).toHaveBeenCalledWith(1);
      
      mockExit.mockRestore();
    });

    test('❌ should handle authentication errors', async () => {
      const mockExit = jest.spyOn(process, 'exit').mockImplementation((() => {}) as any);
      const authError = new Error('Authentication failed');
      
      (mongoose.connect as jest.Mock).mockRejectedValueOnce(authError);

      await connectDB();

      expect(console.error).toHaveBeenCalledWith('MongoDB connection error:', authError);
      expect(mockExit).toHaveBeenCalledWith(1);
      
      mockExit.mockRestore();
    });

    test('✅ should call mongoose.connect with correct parameters', async () => {
      (mongoose.connect as jest.Mock).mockResolvedValueOnce(undefined);

      await connectDB();

      expect(mongoose.connect).toHaveBeenCalledTimes(1);
      expect(mongoose.connect).toHaveBeenCalledWith(expect.any(String));
    });

    test('✅ should not call process.exit on successful connection', async () => {
      const mockExit = jest.spyOn(process, 'exit').mockImplementation((() => {}) as any);
      (mongoose.connect as jest.Mock).mockResolvedValueOnce(undefined);

      await connectDB();

      expect(mockExit).not.toHaveBeenCalled();
      mockExit.mockRestore();
    });
  });

  // INTEGRATION TESTS
  describe('Integration: config + db', () => {
    test('✅ should use the same mongoUri in config and connectDB', async () => {
      process.env.MONGO_URI = 'mongodb://test-integration:27017/testdb';
      
      jest.resetModules();
      const freshConfig = require('../config').default;
      const { connectDB: freshConnectDB } = require('../db');
      
      (mongoose.connect as jest.Mock).mockResolvedValueOnce(undefined);

      await freshConnectDB();

      expect(mongoose.connect).toHaveBeenCalledWith(freshConfig.mongoUri);
      expect(freshConfig.mongoUri).toBe('mongodb://test-integration:27017/testdb');
    });

    test('✅ should handle different MongoDB connection strings', async () => {
      const testUris = [
        'mongodb://user:pass@localhost:27017/db',
        'mongodb+srv://cluster.example.com/db',
        'mongodb://host1,host2,host3/db?replicaSet=rs'
      ];

      for (const testUri of testUris) {
        process.env.MONGO_URI = testUri;
        
        jest.resetModules();
        const { connectDB: freshConnectDB } = require('../db');
        (mongoose.connect as jest.Mock).mockResolvedValueOnce(undefined);

        await freshConnectDB();

        expect(mongoose.connect).toHaveBeenCalledWith(testUri);
        (mongoose.connect as jest.Mock).mockClear();
      }
    });
  });

  // EDGE CASE TESTS
  describe('Edge Cases', () => {
    test('✅ should handle very long MongoDB URIs', async () => {
      const longUri = `mongodb://${'a'.repeat(1000)}:27017/db`;
      process.env.MONGO_URI = longUri;
      
      jest.resetModules();
      const { connectDB: freshConnectDB } = require('../db');
      (mongoose.connect as jest.Mock).mockResolvedValueOnce(undefined);

      await freshConnectDB();

      expect(mongoose.connect).toHaveBeenCalledWith(longUri);
    });

    test('✅ should handle special characters in MongoDB URI', async () => {
      const specialUri = 'mongodb://user:pass!@#$%^&*()@localhost:27017/db';
      process.env.MONGO_URI = specialUri;
      
      jest.resetModules();
      const { connectDB: freshConnectDB } = require('../db');
      (mongoose.connect as jest.Mock).mockResolvedValueOnce(undefined);

      await freshConnectDB();

      expect(mongoose.connect).toHaveBeenCalledWith(specialUri);
    });

    test('✅ should handle numeric port values correctly', () => {
      process.env.PORT = '0'; // Edge case: port 0
      process.env.MONGO_URI = 'mongodb://localhost:0/db'; // Edge case: port 0 in URI
      
      jest.resetModules();
      const freshConfig = require('../config').default;
      
      expect(freshConfig.port).toBe(0);
      expect(freshConfig.mongoUri).toBe('mongodb://localhost:0/db');
    });
  });

  // ERROR RECOVERY TESTS
  describe('Error Recovery', () => {
    test('❌ should exit process only on connection failure', async () => {
      const mockExit = jest.spyOn(process, 'exit').mockImplementation((() => {}) as any);
      
      // First call fails
      (mongoose.connect as jest.Mock)
        .mockRejectedValueOnce(new Error('First attempt failed'))
        .mockResolvedValueOnce(undefined); // Second call succeeds

      await connectDB();

      expect(mockExit).toHaveBeenCalledWith(1);
      expect(console.error).toHaveBeenCalledWith('MongoDB connection error:', expect.any(Error));
      
      mockExit.mockRestore();
    });

    test('✅ should not throw unhandled rejections', async () => {
      (mongoose.connect as jest.Mock).mockRejectedValue(new Error('Connection failed'));
      
      // This should not throw an unhandled rejection
      await expect(connectDB()).resolves.not.toThrow();
    });
  });

  // ENVIRONMENT VARIABLE TESTS
  describe('Environment Variables', () => {
    test('✅ should be resilient to missing environment variables', () => {
      delete process.env.MONGO_URI;
      delete process.env.PORT;
      delete process.env.NODE_ENV;
      
      jest.resetModules();
      const freshConfig = require('../config').default;
      
      expect(freshConfig.mongoUri).toBeDefined();
      expect(freshConfig.port).toBeDefined();
      expect(freshConfig.mongoUri).toBe('mongodb://localhost:27017/newdemo');
      expect(freshConfig.port).toBe(3000);
    });

    test('✅ should handle undefined environment variables', () => {
      process.env.MONGO_URI = undefined as any;
      process.env.PORT = undefined as any;
      
      jest.resetModules();
      const freshConfig = require('../config').default;
      
      expect(freshConfig.mongoUri).toBe('mongodb://localhost:27017/newdemo');
      expect(freshConfig.port).toBe(3000);
    });

    test('✅ should handle null environment variables', () => {
      process.env.MONGO_URI = null as any;
      process.env.PORT = null as any;
      
      jest.resetModules();
      const freshConfig = require('../config').default;
      
      expect(freshConfig.mongoUri).toBe('mongodb://localhost:27017/newdemo');
      expect(freshConfig.port).toBe(3000);
    });
  });
});
});