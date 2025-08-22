// src/utils/__test__/email.test.ts
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { transporter, sendDefaultPasswordEmail } from '../email';

// Mock dependencies
jest.mock('nodemailer');
jest.mock('dotenv');

describe('Email Utility', () => {
  const originalEnv = process.env;
  const originalConsole = { ...console };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    console.log = jest.fn();
    console.error = jest.fn();
  });

  afterAll(() => {
    process.env = originalEnv;
    console.log = originalConsole.log;
    console.error = originalConsole.error;
  });

  // TRANSPORTER TESTS
  describe('transporter', () => {
    test('✅ should create transporter with Gmail service', () => {
      process.env.EMAIL_USER = 'test@gmail.com';
      process.env.EMAIL_PASS = 'test-password';

      // Re-import to get fresh transporter with mocked env
      jest.resetModules();
      const { transporter: freshTransporter } = require('../email');

      expect(nodemailer.createTransport).toHaveBeenCalledWith({
        service: 'gmail',
        auth: {
          user: 'test@gmail.com',
          pass: 'test-password'
        }
      });
    });

    test('✅ should handle missing environment variables gracefully', () => {
      delete process.env.EMAIL_USER;
      delete process.env.EMAIL_PASS;

      jest.resetModules();
      const { transporter: freshTransporter } = require('../email');

      expect(nodemailer.createTransport).toHaveBeenCalledWith({
        service: 'gmail',
        auth: {
          user: undefined,
          pass: undefined
        }
      });
    });

    test('✅ should handle empty string environment variables', () => {
      process.env.EMAIL_USER = '';
      process.env.EMAIL_PASS = '';

      jest.resetModules();
      const { transporter: freshTransporter } = require('../email');

      expect(nodemailer.createTransport).toHaveBeenCalledWith({
        service: 'gmail',
        auth: {
          user: '',
          pass: ''
        }
      });
    });
  });

  // SEND DEFAULT PASSWORD EMAIL TESTS
  describe('sendDefaultPasswordEmail', () => {
    let mockSendMail: jest.Mock;
    let mockTransporter: any;

    beforeEach(() => {
      mockSendMail = jest.fn();
      mockTransporter = {
        sendMail: mockSendMail
      };

      (nodemailer.createTransport as jest.Mock).mockReturnValue(mockTransporter);
      
      process.env.EMAIL_USER = 'admin@company.com';
    });

    test('✅ should send email successfully', async () => {
      const mockResponse = { response: '250 OK' };
      mockSendMail.mockResolvedValue(mockResponse);

      const result = await sendDefaultPasswordEmail(
        'user@example.com',
        'John Doe',
        'tempPassword123'
      );

      expect(mockSendMail).toHaveBeenCalledWith({
        from: '"Admin" <admin@company.com>',
        to: 'user@example.com',
        subject: 'Login credentials',
        text: expect.stringContaining('Hello John Doe')
      });

      expect(console.log).toHaveBeenCalledWith('✅ Email sent:', '250 OK');
      expect(result).toEqual(mockResponse);
    });

    test('✅ should format email content correctly', async () => {
      mockSendMail.mockResolvedValue({ response: '250 OK' });

      await sendDefaultPasswordEmail('user@example.com', 'Jane Smith', 'securePass456');

      const mailOptions = mockSendMail.mock.calls[0][0];
      
      expect(mailOptions.text).toContain('Hello Jane Smith');
      expect(mailOptions.text).toContain('securePass456');
      expect(mailOptions.text).toContain('Please login and change it');
      expect(mailOptions.from).toBe('"Admin" <admin@company.com>');
      expect(mailOptions.to).toBe('user@example.com');
      expect(mailOptions.subject).toBe('Login credentials');
    });

    test('✅ should handle different email formats', async () => {
      mockSendMail.mockResolvedValue({ response: '250 OK' });

      await sendDefaultPasswordEmail('user+test@example.com', 'Test User', 'pass123');

      expect(mockSendMail).toHaveBeenCalled();
      expect(mockSendMail.mock.calls[0][0].to).toBe('user+test@example.com');
    });

    test('✅ should handle names with special characters', async () => {
      mockSendMail.mockResolvedValue({ response: '250 OK' });

      await sendDefaultPasswordEmail('user@example.com', 'John-Doe Smith Jr.', 'pass123');

      const mailOptions = mockSendMail.mock.calls[0][0];
      expect(mailOptions.text).toContain('Hello John-Doe Smith Jr.');
    });

    test('✅ should handle very long passwords', async () => {
      const longPassword = 'a'.repeat(100);
      mockSendMail.mockResolvedValue({ response: '250 OK' });

      await sendDefaultPasswordEmail('user@example.com', 'Test User', longPassword);

      const mailOptions = mockSendMail.mock.calls[0][0];
      expect(mailOptions.text).toContain(longPassword);
    });

    test('❌ should throw error when email sending fails', async () => {
      const mockError = new Error('SMTP connection failed');
      mockSendMail.mockRejectedValue(mockError);

      await expect(
        sendDefaultPasswordEmail('user@example.com', 'John Doe', 'tempPassword123')
      ).rejects.toThrow('Failed to send email');

      expect(console.error).toHaveBeenCalledWith(
        '❌ Email sending error:',
        'SMTP connection failed'
      );
    });

    test('❌ should handle specific SMTP errors', async () => {
      const smtpError = new Error('550 Mailbox not found');
      mockSendMail.mockRejectedValue(smtpError);

      await expect(
        sendDefaultPasswordEmail('nonexistent@example.com', 'John Doe', 'tempPassword123')
      ).rejects.toThrow('Failed to send email');

      expect(console.error).toHaveBeenCalledWith(
        '❌ Email sending error:',
        '550 Mailbox not found'
      );
    });

    test('❌ should handle authentication errors', async () => {
      const authError = new Error('535 Authentication failed');
      mockSendMail.mockRejectedValue(authError);

      await expect(
        sendDefaultPasswordEmail('user@example.com', 'John Doe', 'tempPassword123')
      ).rejects.toThrow('Failed to send email');
    });

    test('✅ should use environment email user in from field', async () => {
      process.env.EMAIL_USER = 'noreply@company.com';
      mockSendMail.mockResolvedValue({ response: '250 OK' });

      await sendDefaultPasswordEmail('user@example.com', 'John Doe', 'tempPassword123');

      expect(mockSendMail.mock.calls[0][0].from).toBe('"Admin" <noreply@company.com>');
    });

    test('✅ should handle missing EMAIL_USER environment variable', async () => {
      delete process.env.EMAIL_USER;
      mockSendMail.mockResolvedValue({ response: '250 OK' });

      await sendDefaultPasswordEmail('user@example.com', 'John Doe', 'tempPassword123');

      expect(mockSendMail.mock.calls[0][0].from).toBe('"Admin" <undefined>');
    });
  });

  // EDGE CASE TESTS
  describe('Edge Cases', () => {
    let mockSendMail: jest.Mock;

    beforeEach(() => {
      mockSendMail = jest.fn();
      (nodemailer.createTransport as jest.Mock).mockReturnValue({
        sendMail: mockSendMail
      });
      process.env.EMAIL_USER = 'test@example.com';
    });

    test('✅ should handle empty recipient email', async () => {
      mockSendMail.mockResolvedValue({ response: '250 OK' });

      await sendDefaultPasswordEmail('', 'John Doe', 'tempPassword123');

      expect(mockSendMail).toHaveBeenCalledWith(expect.objectContaining({
        to: ''
      }));
    });

    test('✅ should handle empty name', async () => {
      mockSendMail.mockResolvedValue({ response: '250 OK' });

      await sendDefaultPasswordEmail('user@example.com', '', 'tempPassword123');

      const mailOptions = mockSendMail.mock.calls[0][0];
      expect(mailOptions.text).toContain('Hello ,');
    });

    test('✅ should handle empty password', async () => {
      mockSendMail.mockResolvedValue({ response: '250 OK' });

      await sendDefaultPasswordEmail('user@example.com', 'John Doe', '');

      const mailOptions = mockSendMail.mock.calls[0][0];
      expect(mailOptions.text).toContain('Your default password is: ');
    });

    test('✅ should handle very long names', async () => {
      const longName = 'A'.repeat(1000);
      mockSendMail.mockResolvedValue({ response: '250 OK' });

      await sendDefaultPasswordEmail('user@example.com', longName, 'tempPassword123');

      const mailOptions = mockSendMail.mock.calls[0][0];
      expect(mailOptions.text).toContain(`Hello ${longName}`);
    });
  });

  // ERROR HANDLING TESTS
  describe('Error Handling', () => {
    let mockSendMail: jest.Mock;

    beforeEach(() => {
      mockSendMail = jest.fn();
      (nodemailer.createTransport as jest.Mock).mockReturnValue({
        sendMail: mockSendMail
      });
      process.env.EMAIL_USER = 'test@example.com';
    });

    test('❌ should throw custom error message on failure', async () => {
      mockSendMail.mockRejectedValue(new Error('Network error'));

      await expect(
        sendDefaultPasswordEmail('user@example.com', 'John Doe', 'tempPassword123')
      ).rejects.toThrow('Failed to send email');
    });

    test('❌ should preserve original error in console', async () => {
      const originalError = new Error('Original SMTP error');
      mockSendMail.mockRejectedValue(originalError);

      try {
        await sendDefaultPasswordEmail('user@example.com', 'John Doe', 'tempPassword123');
      } catch (error) {
        // Expected to throw
      }

      expect(console.error).toHaveBeenCalledWith(
        '❌ Email sending error:',
        'Original SMTP error'
      );
    });

    test('❌ should handle non-Error objects thrown by sendMail', async () => {
      mockSendMail.mockRejectedValue('String error message');

      await expect(
        sendDefaultPasswordEmail('user@example.com', 'John Doe', 'tempPassword123')
      ).rejects.toThrow('Failed to send email');

      expect(console.error).toHaveBeenCalledWith(
        '❌ Email sending error:',
        'String error message'
      );
    });

    test('❌ should handle null errors', async () => {
      mockSendMail.mockRejectedValue(null);

      await expect(
        sendDefaultPasswordEmail('user@example.com', 'John Doe', 'tempPassword123')
      ).rejects.toThrow('Failed to send email');

      expect(console.error).toHaveBeenCalledWith(
        '❌ Email sending error:',
        null
      );
    });
  });

  // INTEGRATION TESTS (with mocked transporter)
  describe('Integration with Nodemailer', () => {
    test('✅ should use the created transporter for sending emails', async () => {
      const mockSendMail = jest.fn().mockResolvedValue({ response: '250 OK' });
      const mockTransporter = { sendMail: mockSendMail };
      
      (nodemailer.createTransport as jest.Mock).mockReturnValue(mockTransporter);
      process.env.EMAIL_USER = 'test@example.com';

      jest.resetModules();
      const { sendDefaultPasswordEmail: freshSendEmail } = require('../email');

      await freshSendEmail('user@example.com', 'John Doe', 'tempPassword123');

      expect(nodemailer.createTransport).toHaveBeenCalled();
      expect(mockSendMail).toHaveBeenCalled();
    });

    test('✅ should configure transporter with correct auth credentials', () => {
      process.env.EMAIL_USER = 'service@company.com';
      process.env.EMAIL_PASS = 'app-specific-password';

      jest.resetModules();
      require('../email');

      expect(nodemailer.createTransport).toHaveBeenCalledWith({
        service: 'gmail',
        auth: {
          user: 'service@company.com',
          pass: 'app-specific-password'
        }
      });
    });
  });

  // SECURITY TESTS
  describe('Security Aspects', () => {
    test('✅ should not log sensitive information', async () => {
      const mockSendMail = jest.fn().mockResolvedValue({ response: '250 OK' });
      (nodemailer.createTransport as jest.Mock).mockReturnValue({ sendMail: mockSendMail });
      process.env.EMAIL_USER = 'test@example.com';

      await sendDefaultPasswordEmail('user@example.com', 'John Doe', 'sensitivePassword123');

      // Check that password is not logged in console
      const consoleCalls = (console.log as jest.Mock).mock.calls;
      const errorCalls = (console.error as jest.Mock).mock.calls;

      const allConsoleOutput = [...consoleCalls, ...errorCalls].flat().join(' ');
      expect(allConsoleOutput).not.toContain('sensitivePassword123');
    });

    test('✅ should use app password in transporter (not real password)', () => {
      process.env.EMAIL_PASS = 'app-specific-password-123';

      jest.resetModules();
      require('../email');

      expect(nodemailer.createTransport).toHaveBeenCalledWith(expect.objectContaining({
        auth: expect.objectContaining({
          pass: 'app-specific-password-123'
        })
      }));
    });
  });
});
// src/utils/__test__/email.exports.test.ts


describe('Email Module Exports', () => {
  test('✅ should export transporter', () => {
    expect(transporter).toBeDefined();
    expect(typeof transporter).toBe('object');
  });

  test('✅ should export sendDefaultPasswordEmail function', () => {
    expect(sendDefaultPasswordEmail).toBeDefined();
    expect(typeof sendDefaultPasswordEmail).toBe('function');
  });

  test('✅ transporter should have sendMail method', () => {
    expect(transporter.sendMail).toBeDefined();
    expect(typeof transporter.sendMail).toBe('function');
  });

  test('✅ sendDefaultPasswordEmail should be async function', () => {
    const asyncFunction = async () => {};
    expect(sendDefaultPasswordEmail.constructor).toBe(asyncFunction.constructor);
  });
});