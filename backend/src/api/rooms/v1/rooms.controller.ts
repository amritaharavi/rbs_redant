// import { Request, Response } from 'express';
// import * as roomService from './rooms.service';


import { Request, Response } from 'express';
import Room from '../../../models/room';
import mongoose from 'mongoose';

export const createRoom = async (req: Request, res: Response) => {
  try {
    const room = new Room(req.body);
    await room.save();
    res.status(201).json({ message: 'Room created successfully', room });
  } catch (error) {
    res.status(500).json({ message: 'Error creating room', error });
  }
};

export const updateRoom = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const room = await Room.findByIdAndUpdate(id, req.body, { new: true });
    if (!room) return res.status(404).json({ message: 'Room not found' });
    res.json({ message: 'Room updated successfully', room });
  } catch (error) {
    res.status(500).json({ message: 'Error updating room', error });
  }
};

export const getRooms = async (req: Request, res: Response) => {
  try {
    const rooms = await Room.find();
    res.json(rooms);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching rooms', error });
  }
};

export const getRoomById = async (req: Request, res: Response) => {
    try {
    const { id } = req.params;
    const room = await Room.findByIdAndUpdate(id, req.body, { new: true });
    if (!room) return res.status(404).json({ message: 'Room not found' });
    return res.status(200).json({
      message: 'Room fetched successfully',
      data: room
    });

  } catch (error) {
    console.error('Error fetching room:', error);
    return res.status(500).json({
      message: 'Failed to fetch room',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};





// 🗑️ Delete a room by ID
export const deleteRoom = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;

    
    // ✅ Check if room exists
    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    // ✅ Delete the room
    await Room.findByIdAndDelete(roomId);

    res.status(200).json({
      message: 'Room deleted successfully',
      deletedRoomId: roomId
    });
  } catch (err) {
    res.status(500).json({
      message: 'Failed to delete room',
      error: err instanceof Error ? err.message : err
    });
  }
};