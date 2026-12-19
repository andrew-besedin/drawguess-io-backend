import { z } from 'zod';

import { sequelize } from '@/database/sequelize';
import { CategorySequelize } from '@/database/schemes/category.scheme';
import { WORD_TEXT_PATTERN, WordSequelize } from '@/database/schemes/word.scheme';
import { logger } from '@/utils/logger';
import miscDictionary from './dictionary/misc.json';
import animalsDictionary from './dictionary/animals.json';
import foodDictionary from './dictionary/food.json';
import objectsDictionary from './dictionary/objects.json';
import professionsDictionary from './dictionary/professions.json';
import sportDictionary from './dictionary/sport.json';
import natureDictionary from './dictionary/nature.json';

const dictionaryFileSchema = z.object({
    name: z.string().trim().min(1),
    words: z.array(z.string()),
});

const DICTIONARY_FILES: unknown[] = [
    miscDictionary,
    animalsDictionary,
    foodDictionary,
    objectsDictionary,
    professionsDictionary,
    sportDictionary,
    natureDictionary,
];

const INSERT_BATCH_SIZE = 500;

const normalizeWord = (word: string): string =>
    word.trim().replace(/\s+/g, ' ').toLowerCase().replaceAll('ё', 'е');

export const seedDictionary = async (): Promise<void> => {
    for (const dictionaryFile of DICTIONARY_FILES) {
        const { name, words } = dictionaryFileSchema.parse(dictionaryFile);

        const normalizedWords = [...new Set(words.map(normalizeWord))];

        const invalidWords = normalizedWords.filter((word) => !WORD_TEXT_PATTERN.test(word));

        if (invalidWords.length > 0) {
            logger.warn(
                `seedDictionary -> Skipping invalid words in category "${name}": ${invalidWords.join(', ')}`,
            );
        }

        const validWords = normalizedWords.filter((word) => WORD_TEXT_PATTERN.test(word));

        await sequelize.transaction(async (transaction) => {
            const [categoryRow] = await CategorySequelize.findOrCreate({
                where: { name },
                transaction,
            });

            for (let offset = 0; offset < validWords.length; offset += INSERT_BATCH_SIZE) {
                await WordSequelize.bulkCreate(
                    validWords
                        .slice(offset, offset + INSERT_BATCH_SIZE)
                        .map((text) => ({ category_id: categoryRow.id, text })),
                    { ignoreDuplicates: true, transaction },
                );
            }
        });
    }
};
