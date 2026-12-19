export type GetAllCategoriesDTOCategoryData = {
    id: number;
    name: string;
};

export type GetAllCategoriesDTO = {
    success: true;
    data: GetAllCategoriesDTOCategoryData[];
};
