import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TranslationService } from './translation.service';

describe('TranslationService', () => {
    let service: TranslationService;
    const mockUrl = 'https://mock.api.com/translate';

    beforeEach(() => {
        service = new TranslationService(mockUrl, 'mock-key');
        // Mock global fetch
        global.fetch = vi.fn() as any;
    });

    it('should call fetch with correct parameters', async () => {
        const mockResponse = { translations: ['Bonjour'] };
        (global.fetch as any).mockResolvedValue({
            ok: true,
            json: async () => mockResponse
        });

        const result = await service.translate(['Hello'], 'FR');

        expect(global.fetch).toHaveBeenCalledWith(mockUrl, expect.objectContaining({
            method: 'POST',
            body: JSON.stringify({ texts: ['Hello'], target_lang: 'FR' })
        }));
        expect(result).toEqual(['Bonjour']);
    });

    it('should throw error on failed response', async () => {
        (global.fetch as any).mockResolvedValue({
            ok: false,
            json: async () => ({ error: 'API Key missing' })
        });

        await expect(service.translate(['Hello'], 'FR')).rejects.toThrow('API Key missing');
    });
});
