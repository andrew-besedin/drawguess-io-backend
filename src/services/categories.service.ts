import { categoryRepository } from '@/database/repositories/category.repository';
import { wordRepository } from '@/database/repositories/word.repository';
import { Category, DEFAULT_CATEGORY_NAME } from '@/entities/category.entity';
import { Services } from '@/services/types';
import { ICategoryRepository } from '@/services/types/interfaces/repositories/category.repository';
import { IWordRepository } from '@/services/types/interfaces/repositories/word.repository';

class CategoriesService {
    private readonly categoryRepository: ICategoryRepository = categoryRepository;
    private readonly wordRepository: IWordRepository = wordRepository;

    getAll = async (): Promise<Services.Responses.GetAllCategoriesDTO> => {
        const categories = await this.categoryRepository.findAll({ order: [['id', 'ASC']] });

        return {
            success: true,
            data: categories.map((category) => ({
                id: category.id,
                name: category.name,
            })),
        };
    };

    findById = (categoryId: number): Promise<Category | null> =>
        this.categoryRepository.findOne({ where: { id: categoryId } });

    findDefault = (): Promise<Category | null> =>
        this.categoryRepository.findOne({ where: { name: DEFAULT_CATEGORY_NAME } });

    pickRandomWords = async ({
        categoryId,
        excludeWords,
        count,
    }: {
        categoryId: number;
        excludeWords: string[];
        count: number;
    }): Promise<string[]> => {
        const unusedWords = await this.wordRepository.findRandomTexts({
            categoryId,
            excludeTexts: excludeWords,
            limit: count,
        });

        if (unusedWords.length > 0) {
            return unusedWords;
        }

        return this.wordRepository.findRandomTexts({
            categoryId,
            excludeTexts: [],
            limit: count,
        });
    };
}

export const categoriesService = new CategoriesService();
