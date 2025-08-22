
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

export const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,   // your Gmail
    pass: process.env.EMAIL_PASS,   // Gmail App Password (not your real Gmail password)
  },
});

// Function to send email
export const sendDefaultPasswordEmail = async (to: string, name: string, password: string) => {
  try {
    const mailOptions = {
      from: `"Admin" <${process.env.EMAIL_USER}>`,
      to,
      subject: "Login credentials",
      text: `Hello ${name},\n\nYour default password is: ${password}\n\nPlease login and change it.`,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Email sent:", info.response);
    return info;
  } catch (error: any) {
    console.error("❌ Email sending error:", error.message);
    throw new Error("Failed to send email");
  }
};
