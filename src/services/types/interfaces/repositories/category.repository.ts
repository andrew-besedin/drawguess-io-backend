import { Category } from '@/entities/category.entity';
import { RepositoryFindMethodOptions } from './shared/types';

export interface ICategoryRepository {
    findOne(params: RepositoryFindMethodOptions): Promise<Category | null>;
    findAll(params?: RepositoryFindMethodOptions): Promise<Category[]>;
}
