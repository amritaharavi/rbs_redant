
// new 2
// import { Request, Response } from 'express';
// import User from '../../../models/users'; // Adjust path if needed
// import { userSchema } from './user.validation';
// import { loginUser } from './user.service';

import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../../../models/users';
import { UserSchema } from './user.validation';
import nodemailer from "nodemailer";
import { sendDefaultPasswordEmail } from "../../../utils/email";

// create user
export const createUser = async (req: Request, res: Response) => {
  try {
    // Validate request body
    const { error, value } = UserSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { name, email, password, role } = value;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save new user
    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      role
    });

    await newUser.save();

//     // Hide password in response
//     const { password: _, ...userWithoutPassword } = newUser.toObject();

//     res.status(201).json({
//       message: 'User created successfully',
//       user: userWithoutPassword
//     });
//  } catch (err) {
//     console.error('Create User error:', err);
//     res.status(500).json({ error: 'Internal server error' });
//   }
// };
    


  // ✅ Send email with default password
    await sendDefaultPasswordEmail(email, name, password);

    const { password: _, ...userWithoutPassword } = newUser.toObject();

    res.status(201).json({
      message: 'User created successfully, default password sent to email',
      user: userWithoutPassword
    });
  } catch (err) {
    console.error('Create User error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};


export const updatePassword = async (req, res) => {
  try {
    const { email, oldPassword, newPassword } = req.body;

    // Basic input validation
    if (!email || !oldPassword || !newPassword) {
      return res.status(400).json({ error: "Email, old password, and new password are required" });
    }

    const user = await User.findOne({ email });
    if (!user || !user.password) {
      return res.status(404).json({ error: "User not found or password not set" });
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: "Old password is incorrect" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: "Password updated successfully" });
  } catch (err) {
    console.error("Update password error:", err);
    res.status(500).json({ error: "Server error" });
  }
};


// 📥 Get all users
export const getAllUsers = async (_req: Request, res: Response) => {
  try {
    const users = await User.find();
    res.status(200).json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

// 🔍 Get user by ID
export const getUserById = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.status(200).json(user);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
};

// 🔄 Update user by ID
export const updateUser = async (req: Request, res: Response) => {
  try {
    const { error, value } = UserSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const updatedUser = await User.findByIdAndUpdate(req.params.id, value, {
      new: true,
      runValidators: true
    });

    if (!updatedUser) return res.status(404).json({ error: 'User not found' });
    res.status(200).json({ message: 'User updated successfully', user: updatedUser });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user' });
  }
};

// ❌ Delete user by ID
export const deleteUser = async (req: Request, res: Response) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id);
    if (!deletedUser) return res.status(404).json({ error: 'User not found' });
    res.status(200).json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete user' });
  }
};
// jwt
const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';
console.log("jwt")
export const login = async (req: Request, res: Response) => {
  try {
    // Validate request body
    const { error, value } = UserSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    const { email, password } = value;
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: 'Invalid email ' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid  password' });
    }

    // Make sure JWT secret exists
    if (!JWT_SECRET) {
      console.error('JWT_SECRET is missing');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    // Generate token with role
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    // Hide password
    const { password: _, ...userWithoutPassword } = user.toObject();

    res.status(200).json({
      message: 'Login successful',
      token,
      user: userWithoutPassword
    });
  if (error) {
  return res.status(400).json({ message: error.details[0].message });
}

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};


export const logout = (_req: Request, res: Response) => {
  res.status(200).json({ message: 'Logged out successfully' });
}; 
