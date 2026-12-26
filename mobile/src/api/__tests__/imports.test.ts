import { apiRequest } from '../client';
import { importLink, listImportedLinks } from '../imports';

jest.mock('../client', () => ({ apiRequest: jest.fn() }));

const link = { id: '1', url: 'https://example.com', sourcePlatform: 'OTHER', createdAt: '' };

describe('imports api', () => {
  it('posts the url and returns the saved link', async () => {
    (apiRequest as jest.Mock).mockResolvedValue(link);

    await expect(importLink(link.url)).resolves.toEqual(link);
    expect(apiRequest).toHaveBeenCalledWith('/imported-links', {
      method: 'POST',
      body: { url: link.url },
    });
  });

  it('unwraps the list', async () => {
    (apiRequest as jest.Mock).mockResolvedValue({ items: [link] });

    await expect(listImportedLinks()).resolves.toEqual([link]);
    expect(apiRequest).toHaveBeenCalledWith('/imported-links');
  });
});
