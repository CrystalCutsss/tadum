// Публичный API сущности limit.
export type * from './model/types';
export { computeLimitAmounts, computeTurnover, isChecklistCompleted, limitView } from './model/amounts';
export { availableOf, hasClientHome, homeLimits, limitShare, parseAmount, type LimitShare } from './model/home';
export { dealsQuery, limitQuery, limitsQuery } from './api/queries';
