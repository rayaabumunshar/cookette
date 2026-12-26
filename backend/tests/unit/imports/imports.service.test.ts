import { ImportService } from '../../../src/modules/imports/imports.service';
import { createInMemoryRepositories } from '../../../src/repositories/memory';

const url = 'https://www.tiktok.com/@chef/video/1';

async function setup() {
  const repos = createInMemoryRepositories();
  const user = (email: string) =>
    repos.users.create({ displayName: 'Test', email, passwordHash: 'x' });
  const [maya, lina] = [await user('maya@example.com'), await user('lina@example.com')];
  return { service: new ImportService(repos.importedLinks), maya, lina };
}

describe('ImportService', () => {
  it('saves a link with the platform it detected', async () => {
    const { service, maya } = await setup();

    expect(await service.importLink(maya.id, url)).toEqual({
      id: expect.any(String),
      url,
      sourcePlatform: 'TIKTOK',
      createdAt: expect.any(String),
    });
  });

  it('409 LINK_ALREADY_IMPORTED when the same user imports the link again', async () => {
    const { service, maya } = await setup();
    await service.importLink(maya.id, url);

    await expect(service.importLink(maya.id, url)).rejects.toMatchObject({
      status: 409,
      code: 'LINK_ALREADY_IMPORTED',
    });
    expect((await service.listLinks(maya.id)).items).toHaveLength(1);
  });

  it('lets another user import the same link, and lists only the own links', async () => {
    const { service, maya, lina } = await setup();
    await service.importLink(maya.id, url);
    await service.importLink(maya.id, 'https://example.com/soup');
    await service.importLink(lina.id, url);

    const urls = async (id: string) => (await service.listLinks(id)).items.map((l) => l.url);
    expect(await urls(maya.id)).toEqual(['https://example.com/soup', url]);
    expect(await urls(lina.id)).toEqual([url]);
  });
});
