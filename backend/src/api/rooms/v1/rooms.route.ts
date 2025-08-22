

import express from 'express';
import { createRoom, updateRoom, getRooms,deleteRoom, getRoomById } from './rooms.controller';
import { authMiddleware,adminOnly } from '../../../middlewares/auth.middleware';

const router = express.Router();

// GET → Employees & Admins
router.get('/rooms', authMiddleware, getRooms);
 
router.get('/:id', authMiddleware, getRoomById);
// POST → Only Admin
router.post('/room', authMiddleware, adminOnly, createRoom);

// PUT → Only Admin
router.put('/:id', authMiddleware, adminOnly, updateRoom);
// delete room
console.log("route")
router.delete('/:id',deleteRoom );
export default router;

