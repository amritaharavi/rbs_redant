// import mongoose, { Schema } from 'mongoose';

// const userSchema = new Schema({
//   name: String,
//   email: String,
//   password_hash: String,
//   role_id: { type: Schema.Types.ObjectId, ref: 'Role' },
//   created_at: { type: Date, default: Date.now },
// });

// export const User = mongoose.model('User', userSchema);

// import mongoose from "mongoose";

// const userSchema = new mongoose.Schema({
//   name: { type: String, required: true },
//   email: { type: String, required: true }
// });


// import mongoose from 'mongoose';

// const userSchema = new mongoose.Schema({
//   name: { type: String, required: true },
//   email: { type: String, required: true },
// });

// // Named export (optional, if you need it elsewhere)
// export const User = mongoose.model('User', userSchema);

// // Default export
// export default mongoose.model('User', userSchema);

// new2
import mongoose from 'mongoose';
import bcrypt from "bcryptjs";

const UserSchema = new mongoose.Schema(
  {
  name: { type: String, required: true },
  email: { type: String, required: true },
 password: { type: String, required: true },
  isFirstLogin: { type: Boolean, default: true },
  role: {
    type: String,
    enum: ['admin', 'employee'],
    required: true
  }
  },

  {
    timestamps: true // ✅ Adds createdAt and updatedAt fields
  }
);
  
// // hash password before saving
// UserSchema.pre("save", async function (next) {
//   if (!this.isModified("password")) return next();
//   this.password = await bcrypt.hash(this.password, 10);
//   next();
// });

// Named export
export const User = mongoose.model('User', UserSchema);

// Default export
export default mongoose.model('User', UserSchema);





