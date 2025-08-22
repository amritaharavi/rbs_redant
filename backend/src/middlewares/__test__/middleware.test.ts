// src/middlewares/__test__/auth.middleware.test.ts
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { authMiddleware, adminOnly, AuthRequest } from '../auth.middleware';

// Mock jwt
jest.mock('jsonwebtoken');

describe('Auth Middleware', () => {
  let mockRequest: Partial<AuthRequest>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let responseObject: any;

  beforeEach(() => {
    mockRequest = {
      headers: {}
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
    process.env.JWT_SECRET = 'test-secret';
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // AUTH MIDDLEWARE TESTS
  describe('authMiddleware', () => {
    test('✅ should call next() with valid token', () => {
      mockRequest.headers = {
        authorization: 'Bearer valid-token'
      };

      const mockDecoded = { id: 'user123', email: 'test@example.com', role: 'user' };
      (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(jwt.verify).toHaveBeenCalledWith('valid-token', 'test-secret');
      expect(mockRequest.user).toEqual(mockDecoded);
      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    test('❌ should return 401 if no authorization header', () => {
      mockRequest.headers = {};

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(responseObject.error).toBe('No token provided');
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('❌ should return 401 if authorization header does not start with Bearer', () => {
      mockRequest.headers = {
        authorization: 'Invalid valid-token'
      };

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(responseObject.error).toBe('No token provided');
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('❌ should return 401 if authorization header is missing Bearer prefix', () => {
      mockRequest.headers = {
        authorization: 'valid-token' // Missing "Bearer " prefix
      };

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(responseObject.error).toBe('No token provided');
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('❌ should return 401 if token is empty after Bearer', () => {
      mockRequest.headers = {
        authorization: 'Bearer '
      };

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(responseObject.error).toBe('No token provided');
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('❌ should return 401 if token verification fails', () => {
      mockRequest.headers = {
        authorization: 'Bearer invalid-token'
      };

      (jwt.verify as jest.Mock).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(responseObject.error).toBe('Invalid token');
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('❌ should return 401 if jwt.verify throws any error', () => {
      mockRequest.headers = {
        authorization: 'Bearer expired-token'
      };

      (jwt.verify as jest.Mock).mockImplementation(() => {
        throw new Error('Token expired');
      });

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(responseObject.error).toBe('Invalid token');
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('✅ should use default JWT_SECRET if env variable is missing', () => {
      delete process.env.JWT_SECRET;
      
      mockRequest.headers = {
        authorization: 'Bearer valid-token'
      };

      const mockDecoded = { id: 'user123', email: 'test@example.com', role: 'user' };
      (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(jwt.verify).toHaveBeenCalledWith('valid-token', 'your_jwt_secret');
      expect(mockNext).toHaveBeenCalled();
    });

    test('✅ should handle different token formats correctly', () => {
      mockRequest.headers = {
        authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
      };

      const mockDecoded = { id: 'user123', email: 'test@example.com', role: 'user' };
      (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(jwt.verify).toHaveBeenCalled();
      expect(mockNext).toHaveBeenCalled();
    });

    test('✅ should handle case-insensitive authorization header', () => {
      mockRequest.headers = {
        authorization: 'bearer valid-token' // lowercase 'bearer'
      };

      const mockDecoded = { id: 'user123', email: 'test@example.com', role: 'user' };
      (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(jwt.verify).toHaveBeenCalledWith('valid-token', 'test-secret');
      expect(mockNext).toHaveBeenCalled();
    });

    test('✅ should handle extra spaces in authorization header', () => {
      mockRequest.headers = {
        authorization: 'Bearer   valid-token' // extra spaces
      };

      const mockDecoded = { id: 'user123', email: 'test@example.com', role: 'user' };
      (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(jwt.verify).toHaveBeenCalledWith('valid-token', 'test-secret');
      expect(mockNext).toHaveBeenCalled();
    });
  });

  // ADMIN ONLY MIDDLEWARE TESTS
  describe('adminOnly', () => {
    test('✅ should call next() for admin user', () => {
      mockRequest.user = { id: 'admin123', email: 'admin@example.com', role: 'admin' };

      adminOnly(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    test('❌ should return 403 for non-admin user', () => {
      mockRequest.user = { id: 'user123', email: 'user@example.com', role: 'employee' };

      adminOnly(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(responseObject.error).toBe('Access denied: Admins only');
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('❌ should return 403 if user is undefined', () => {
      mockRequest.user = undefined;

      adminOnly(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(responseObject.error).toBe('Access denied: Admins only');
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('❌ should return 403 if user role is missing', () => {
      mockRequest.user = { id: 'user123', email: 'user@example.com', role: '' as any };

      adminOnly(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(responseObject.error).toBe('Access denied: Admins only');
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('❌ should return 403 for invalid role types', () => {
      mockRequest.user = { id: 'user123', email: 'user@example.com', role: 'superuser' as any };

      adminOnly(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(responseObject.error).toBe('Access denied: Admins only');
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('✅ should work with isFirstLogin property present', () => {
      mockRequest.user = { 
        id: 'admin123', 
        email: 'admin@example.com', 
        role: 'admin',
        isFirstLogin: true 
      };

      adminOnly(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    test('✅ should work with isFirstLogin property false', () => {
      mockRequest.user = { 
        id: 'admin123', 
        email: 'admin@example.com', 
        role: 'admin',
        isFirstLogin: false 
      };

      adminOnly(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });
  });

  // INTEGRATION TESTS - Both middlewares together
  describe('Integration: authMiddleware + adminOnly', () => {
    test('✅ should allow admin access when both middlewares pass', () => {
      mockRequest.headers = {
        authorization: 'Bearer admin-token'
      };

      const mockDecoded = { id: 'admin123', email: 'admin@example.com', role: 'admin' };
      (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

      // First auth middleware
      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, () => {
        // Then adminOnly middleware
        adminOnly(mockRequest as AuthRequest, mockResponse as Response, mockNext);
      });

      expect(mockNext).toHaveBeenCalled();
    });

    test('❌ should block non-admin access even with valid token', () => {
      mockRequest.headers = {
        authorization: 'Bearer user-token'
      };

      const mockDecoded = { id: 'user123', email: 'user@example.com', role: 'employee' };
      (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

      // First auth middleware
      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, () => {
        // Then adminOnly middleware
        adminOnly(mockRequest as AuthRequest, mockResponse as Response, mockNext);
      });

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('❌ should block access if auth middleware fails', () => {
      mockRequest.headers = {
        authorization: 'Bearer invalid-token'
      };

      (jwt.verify as jest.Mock).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  // EDGE CASE TESTS
  describe('Edge Cases', () => {
    test('✅ should handle very long tokens', () => {
      const longToken = 'a'.repeat(1000);
      mockRequest.headers = {
        authorization: `Bearer ${longToken}`
      };

      const mockDecoded = { id: 'user123', email: 'test@example.com', role: 'user' };
      (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(jwt.verify).toHaveBeenCalledWith(longToken, 'test-secret');
      expect(mockNext).toHaveBeenCalled();
    });

    test('❌ should handle malformed authorization header with multiple spaces', () => {
      mockRequest.headers = {
        authorization: 'Bearer    token   extra' // Multiple spaces and extra text
      };

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      // Should still extract 'token' and try to verify it
      expect(jwt.verify).toHaveBeenCalledWith('token', 'test-secret');
    });

    test('✅ should handle special characters in tokens', () => {
      const specialToken = 'token-with-special-chars-!@#$%^&*()_+';
      mockRequest.headers = {
        authorization: `Bearer ${specialToken}`
      };

      const mockDecoded = { id: 'user123', email: 'test@example.com', role: 'user' };
      (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(jwt.verify).toHaveBeenCalledWith(specialToken, 'test-secret');
      expect(mockNext).toHaveBeenCalled();
    });
  });

  // SECURITY TESTS
  describe('Security Tests', () => {
    test('❌ should not expose JWT secret in error messages', () => {
      mockRequest.headers = {
        authorization: 'Bearer invalid-token'
      };

      (jwt.verify as jest.Mock).mockImplementation(() => {
        throw new Error('Invalid signature');
      });

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(responseObject.error).toBe('Invalid token');
      expect(responseObject.error).not.toContain('test-secret');
      expect(responseObject.error).not.toContain('your_jwt_secret');
    });

    test('✅ should not modify request object when auth fails', () => {
      const originalRequest = { ...mockRequest };
      mockRequest.headers = {
        authorization: 'Invalid format'
      };

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockRequest.user).toBeUndefined();
      // Ensure other properties aren't modified
      expect(mockRequest.headers).toEqual(originalRequest.headers);
    });
  });

  // TYPE SAFETY TESTS
  describe('Type Safety', () => {
    test('✅ should properly extend Request type with user property', () => {
      mockRequest.headers = {
        authorization: 'Bearer valid-token'
      };

      const mockDecoded = { id: 'user123', email: 'test@example.com', role: 'user' };
      (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      // TypeScript should recognize the user property
      expect(mockRequest.user).toBeDefined();
      if (mockRequest.user) {
        expect(mockRequest.user.id).toBe('user123');
        expect(mockRequest.user.email).toBe('test@example.com');
        expect(mockRequest.user.role).toBe('user');
      }
    });

    test('✅ should handle optional isFirstLogin property', () => {
      mockRequest.headers = {
        authorization: 'Bearer valid-token'
      };

      const mockDecoded = { 
        id: 'user123', 
        email: 'test@example.com', 
        role: 'user',
        isFirstLogin: true 
      };
      (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

      authMiddleware(mockRequest as AuthRequest, mockResponse as Response, mockNext);

      expect(mockRequest.user).toBeDefined();
      if (mockRequest.user) {
        expect(mockRequest.user.isFirstLogin).toBe(true);
      }
    });
  });
});