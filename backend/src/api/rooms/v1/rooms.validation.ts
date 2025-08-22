import * as Joi from 'joi';

import { Request, Response, NextFunction } from 'express';

const roomSchema = Joi.object({
  name: Joi.string().required(),
  capacity: Joi.number().integer().min(1).required(),
});

export const validateCreateRoom = (req: Request, res: Response, next: NextFunction) => {
  const { error } = roomSchema.validate(req.body);
  if (error) return res.status(400).json({ error: error.details[0].message });
  next();
};
