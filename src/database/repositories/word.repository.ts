import { Op } from 'sequelize';

import { IWordRepository } from '@/services/types/interfaces/repositories/word.repository';
import { sequelize } from '@/database/sequelize';
import { WordSequelize } from '@/database/schemes/word.scheme';

export class WordRepository implements IWordRepository {
    findRandomTexts = async ({
        categoryId,
        excludeTexts,
        limit,
    }: {
        categoryId: number;
        excludeTexts: string[];
        limit: number;
    }): Promise<string[]> => {
        const wordRows = await WordSequelize.findAll({
            where: {
                category_id: categoryId,
                ...(excludeTexts.length > 0 ? { text: { [Op.notIn]: excludeTexts } } : {}),
            },
            attributes: ['text'],
            order: sequelize.random(),
            limit,
        });

        return wordRows.map((wordRow) => wordRow.text);
    };
}

export const wordRepository = new WordRepository();
