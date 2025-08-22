
// new2
import Joi from 'joi';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export const UserSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(50)
    .required()
    .messages({
      'string.base': 'Name must be a string',
      'string.empty': 'Name is required',
      'string.min': 'Name must be at least 2 characters',
      'string.max': 'Name must be at most 50 characters',
      'any.required': 'Name is required'
    }),

  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.base': 'Email must be a string',
      'string.email': 'Email must be a valid email address',
      'string.empty': 'Email is required',
      'any.required': 'Email is required'
    }),

  password: Joi.string()
    .min(6)
    .required()
    .messages({
      'string.base': 'Password must be a string',
      'string.empty': 'Password is required',
      'string.min': 'Password must be at least 6 characters',
      'any.required': 'Password is required'
    }),

  role: Joi.string()
    .valid('admin', 'employee')
    .required()
    .messages({
      'string.base': 'Role must be a string',
      'any.only': 'Role must be either admin or employee',
      'string.empty': 'Role is required',
      'any.required': 'Role is required'
    })
});

// const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';

// export const validateJWT = (req: Request, res: Response, next: NextFunction) => {
//   const token = req.headers.authorization?.split(' ')[1]; // Bearer <token>

//   if (!token) {
//     return res.status(401).json({ message: 'No token provided' });
//   }

//   jwt.verify(token, JWT_SECRET, (err, decoded) => {
//     if (err) {
//       return res.status(401).json({ message: 'Invalid token' });
//     }
//     req.user = decoded;
//     next();
//   });
// };
