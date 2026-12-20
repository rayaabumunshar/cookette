import type { PublishedRecipeQueries } from '../../repositories/types';

export class CommunityService {
  constructor(private readonly published: PublishedRecipeQueries) {}
}
