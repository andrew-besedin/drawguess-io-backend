export const DEFAULT_CATEGORY_NAME = 'Разное';

type CategoryState = {
    id: number;
    name: string;
};

export class Category {
    private state: CategoryState;

    constructor(params: { id: number; name: string }) {
        this.state = {
            ...params,
        };
    }

    get id(): number {
        return this.state.id;
    }

    get name(): string {
        return this.state.name;
    }
}
