// import mongoose, { Schema } from 'mongoose';

// const roomSchema = new Schema({
//   room_name: String,
//   capacity: Number,
//   location: String,
//   equipment: String,
// });

// export const Room = mongoose.model('Room', roomSchema);


// import mongoose from "mongoose";

// const roomSchema = new mongoose.Schema({
//   name: { type: String, required: true },
//   capacity: { type: Number, required: true }
// });

// export const Room = mongoose.model("Room", roomSchema);

// import mongoose from 'mongoose';

// const roomSchema = new mongoose.Schema({
//   name: { type: String, required: true },
//   capacity: { type: Number, required: true }
// });

// const RoomModel = mongoose.model('Room', roomSchema);

// export default RoomModel;
import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema({
  name: { type: String, required: true },
  capacity: { type: Number, required: true },
  equipments: [
    {
      name: { type: String, required: true },   // Equipment name (e.g., Projector)
      quantity: { type: Number, default: 1 } // How many of this equipment
    }
  ]
}, { timestamps: true });

const RoomModel = mongoose.model('Room', roomSchema);

export default RoomModel;
