import { ServerResponse } from '@/controllers/types/dto/responses/shared/responses-typing/response';
import { GetServerError } from '@/controllers/types/dto/responses/shared/shared.response';

export type GetAllCategoriesDTOCategoryData = {
    id: number;
    name: string;
};

export type GetAllCategoriesResponse = ServerResponse<
    GetAllCategoriesDTOCategoryData[],
    GetServerError
>;
