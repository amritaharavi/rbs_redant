
// mew2
import express from 'express';
import {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser
} from './user.controller';

import { Router } from 'express';
import {login, logout,updatePassword} from './user.controller';
import { authMiddleware,adminOnly } from '../../../middlewares/auth.middleware';
// email
// import { createEmployee } from './user.service';
import {  sendDefaultPasswordEmail } from "../../../utils/email";



const router = express.Router();

// POST: Create a new user

router.post('/user',authMiddleware,adminOnly,createUser); 

// GET: Get all users
router.get('/users',getAllUsers);

// GET: Get user by ID
router.get('/:id', getUserById);

// PUT: Update user by ID
router.put('/:id', updateUser);

// DELETE: Delete user by ID
router.delete('/:id', deleteUser);
// jwt


router.post('/login', login);
router.post('/logout', logout); 
// emp updates password
 router.post("/update-password", updatePassword);

//  Export the router
export default router;
