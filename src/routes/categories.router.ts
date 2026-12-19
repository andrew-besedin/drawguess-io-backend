import express from 'express';

import { categoriesController } from '@/controllers/categories.controller';

export const categoriesRouter = express.Router();

categoriesRouter.get('/', categoriesController.getAll.bind(categoriesController));
