

// import mongoose from "mongoose";

// const bookingSchema = new mongoose.Schema({
//   userName: { type: String, required: true },
//   email: { type: String, required: true },
//   roomName: { type: String, required: true },
//   // date: { type: Date, required: true }
//    date: { type: Date, default: Date.now }
// });

// export const Booking = mongoose.model("Booking", bookingSchema);
// export default mongoose.model('Booking', bookingSchema);
import { Schema, model, Document, Types } from 'mongoose';

interface Attendee {
  name: string;
  email: string;
}

export interface BookingDocument extends Document {
  roomId: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  startTime: Date;
  endTime: Date;
  booking_status: 'confirmed' | 'cancelled' | 'pending';
  attendees: Attendee[];
}

const attendeeSchema = new Schema<Attendee>({
  name: { type: String, required: true },
  email: { type: String, required: true }
}, { _id: false });

const bookingSchema = new Schema<BookingDocument>({
  roomId: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  booking_status: {
    type: String,
    enum: ['confirmed', 'cancelled']
    
  },
  attendees: { type: [attendeeSchema], default: [] }
 }, {timestamps:true});//automatically generates createdAt and UpdatedAt

const Booking = model<BookingDocument>('Booking', bookingSchema);

export default Booking;