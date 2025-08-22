// interface Booking {
//   id: string;
//   userId: string;
//   roomId: string;
//   date: string;
// }

// const bookings: Booking[] = [];

// export const createBooking = async (data: Booking): Promise<Booking> => {
//   const newBooking = { ...data, id: String(Date.now()) };
//   bookings.push(newBooking);
//   return newBooking;
// };

// export const getBookingById = async (id: string): Promise<Booking | undefined> => {
//   return bookings.find(booking => booking.id === id);
// };

import BookingModel from '../../../models/bookings'; // adjust path if needed

export const createBookingg = async (data: {
  userId: string;
  roomId: string;
  date: string;
}) => {
  console.log("entered service")
  const newBooking = new BookingModel(data);
  return await newBooking.save();
};

export const getBookingg = async (id: string) => {
  return await BookingModel.findById(id);
};
