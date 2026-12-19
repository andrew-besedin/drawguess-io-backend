export interface IWordRepository {
    findRandomTexts(params: {
        categoryId: number;
        excludeTexts: string[];
        limit: number;
    }): Promise<string[]>;
}
