export class TranslationService {
    constructor(
        private apiUrl: string,
        private apiKey: string
    ) { }

    async translate(texts: string[], targetLang: string): Promise<string[]> {
        const response = await fetch(this.apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({ texts, target_lang: targetLang }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Translation failed');
        }

        const data = await response.json();
        return data.translations;
    }
}

// In production, this is the URL of the deployed Cloudflare Worker or Supabase function
const TRANSLATE_API_URL = import.meta.env.VITE_TRANSLATE_API_URL || 'http://localhost:8787';
const TRANSLATE_API_KEY = import.meta.env.VITE_TRANSLATE_API_KEY || ''; // Optional key if using a protected endpoint

export const translationService = new TranslationService(TRANSLATE_API_URL, TRANSLATE_API_KEY);
