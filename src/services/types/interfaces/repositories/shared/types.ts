import {
    CountOptions,
    CreateOptions,
    DestroyOptions,
    FindOptions,
    QueryOptions,
    UpdateOptions,
} from 'sequelize';

export type RepositoryFindMethodOptions = FindOptions;
export type RepositoryUpdateMethodOptions = Omit<UpdateOptions, 'returning'>;
export type RepositoryCountMethodOptions = Omit<CountOptions, 'group'>;
export type RepositoryCreateMethodOptions = CreateOptions;
export type RepositoryDeleteMethodOptions = DestroyOptions;
export type RepositoryQueryMethodOptions = Pick<QueryOptions, 'transaction'>;
