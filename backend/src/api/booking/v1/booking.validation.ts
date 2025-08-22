import * as Joi from 'joi';
import { Request, Response, NextFunction } from 'express';

console.log("Validation file loaded"); // This should show when server starts

const bookingSchema = Joi.object({
  roomId: Joi.string().required(),
  date: Joi.date().iso().greater('now').required()
});

// Make sure this is exported correctly
export const validateCreateBooking = (req: Request, res: Response, next: NextFunction) => {
  console.log('✅ Validation middleware executing'); // Add this
  const { error } = bookingSchema.validate(req.body);
  if (error) {
    console.log('❌ Validation error:', error.details[0].message);
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: error.details[0].message
    });
  }
  console.log('✅ Validation passed');
  next();
};
