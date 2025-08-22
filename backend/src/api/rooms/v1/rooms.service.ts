



import RoomModel from '../../../models/room'; // adjust path if needed

export const createRoom = async (data: { name: string; capacity: number }) => {
  const newRoom = new RoomModel(data);
  return await newRoom.save();
};

export const getRoom = async (id: string) => {
  return await RoomModel.findById(id);
};
