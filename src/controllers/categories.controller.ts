import { RequestHandler } from 'express';

import { categoriesService } from '@/services/categories.service';
import { Controllers } from '@/controllers/types';

class CategoriesController {
    getAll: RequestHandler<unknown, Controllers.Responses.GetAllCategoriesResponse> = async (
        _req,
        res,
    ) => {
        const getAllResult = await categoriesService.getAll();

        res.status(200).send({
            success: true,
            result: getAllResult.data.map((category) => ({
                id: category.id,
                name: category.name,
            })),
        });
    };
}

export const categoriesController = new CategoriesController();
