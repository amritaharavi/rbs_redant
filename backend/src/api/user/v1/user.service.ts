
// import UserModel from '../../../models/users'; 
// import nodemailer from "nodemailer";

// export const createEmployee = async (data: any) => {
//   const defaultPassword = "Welcome@123"; // default password
//   const user = new UserModel({
//     ...data,
//     role: "employee",
//     password: defaultPassword, // hashed in model
//     isFirstLogin: true
//   });
//   await user.save();

//   // send email with default password
//   const transporter = nodemailer.createTransport({
//     service: "gmail",
//     auth: {
//       user: process.env.EMAIL_USER,
//       pass: process.env.EMAIL_PASS
//     }
//   });

//   await transporter.sendMail({
//     from: process.env.EMAIL_USER,
//     to: user.email,
//     subject: "Your Account Created",
//     text: `Hello ${user.name},\n\nYour account has been created.\nDefault password: ${defaultPassword}\nPlease login and change your password.`
//   });

//   return user;
// };
// email login
// import UserModel from "../../../models/users";
// import { sendMail } from "../../../utils/email";

// export const createEmployee = async (data: any) => {
//   const defaultPassword = "Welcome@123";

//   const user = new UserModel({
//     ...data,
//     role: "employee",
//     password: defaultPassword, // hash handled in schema
//     isFirstLogin: true,
//   });

//   await user.save();

//   // send email
//   await sendMail(user.email, user.name, defaultPassword);

//   return user;
// };
