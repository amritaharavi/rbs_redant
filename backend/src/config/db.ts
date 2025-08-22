



// new



import mongoose from 'mongoose';
import dotenv from 'dotenv';
import config from './config';

// dotenv.config();

export const connectDB = async () => {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
};


