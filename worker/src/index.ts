export interface Env {
    DEEPL_API_KEY: string;
    DEEPL_API_URL: string;
}

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export default {
    async fetch(request: Request, env: Env, ctx: any): Promise<Response> {
        if (request.method === 'OPTIONS') {
            return new Response(null, { headers: corsHeaders });
        }

        if (request.method !== 'POST') {
            return new Response('Method Not Allowed', { status: 405 });
        }

        try {
            const { texts, target_lang } = await request.json() as { texts: string[]; target_lang: string };

            if (!texts || !target_lang) {
                return new Response(
                    JSON.stringify({ error: 'Missing texts or target_lang' }),
                    { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
                );
            }

            if (!env.DEEPL_API_KEY) {
                return new Response(
                    JSON.stringify({ error: 'DeepL API key not configured' }),
                    { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
                );
            }

            // DeepL expects each text string to be a separate 'text' parameter in the body
            const body = new URLSearchParams();
            texts.forEach(t => body.append('text', t));
            body.append('target_lang', target_lang);

            const response = await fetch(env.DEEPL_API_URL, {
                method: 'POST',
                headers: {
                    'Authorization': `DeepL-Auth-Key ${env.DEEPL_API_KEY}`,
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: body.toString(),
            });

            if (!response.ok) {
                const errorData = await response.text();
                return new Response(
                    JSON.stringify({ error: `DeepL API error: ${errorData}` }),
                    { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
                );
            }

            const data = await response.json() as any;
            const translations = data.translations.map((t: any) => t.text);

            return new Response(
                JSON.stringify({ translations }),
                { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        } catch (error: any) {
            return new Response(
                JSON.stringify({ error: error.message }),
                { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }
    },
};
