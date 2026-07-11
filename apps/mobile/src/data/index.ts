/**
 * リポジトリの選択。Phase 2はモック固定、Phase 3でsupabase実装に差し替える
 * （画面側はこの `repo` だけを参照すること）。
 */
import type { Repository } from './repository';
import { mockRepo } from './mock/mockRepo';

export const repo: Repository = mockRepo;
export type { Repository, GenerateStoryInput } from './repository';
