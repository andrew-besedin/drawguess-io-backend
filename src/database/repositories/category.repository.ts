import { RepositoryFindMethodOptions } from '@/services/types/interfaces/repositories/shared/types';
import { ICategoryRepository } from '@/services/types/interfaces/repositories/category.repository';
import { Category } from '@/entities/category.entity';
import { CategorySequelize } from '@/database/schemes/category.scheme';

export class CategoryRepository implements ICategoryRepository {
    mapRowToEntity = (categoryRow: CategorySequelize): Category =>
        new Category({
            id: categoryRow.id,
            name: categoryRow.name,
        });

    findOne = async (params: RepositoryFindMethodOptions): Promise<Category | null> => {
        const categoryRow = await CategorySequelize.findOne(params);

        if (categoryRow === null) {
            return null;
        }

        return this.mapRowToEntity(categoryRow);
    };

    findAll = async (params?: RepositoryFindMethodOptions): Promise<Category[]> => {
        const categoryRows = await CategorySequelize.findAll(params);

        return categoryRows.map((categoryRow) => this.mapRowToEntity(categoryRow));
    };
}

export const categoryRepository = new CategoryRepository();
