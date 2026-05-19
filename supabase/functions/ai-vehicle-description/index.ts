import { corsHeaders } from '../_shared/cors.ts';

const GEMINI_ENDPOINT =
  'https://app-bnogel6hitq9-api-VaOwP8E7dJqa.gateway.appmedo.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse';

interface VehicleSpec {
  make: string;
  model: string;
  year: number | string;
  mileage?: number | string;
  price?: number | string;
  condition?: string;
  fuel_type?: string;
  transmission?: string;
  body_type?: string;
  engine_size?: string;
  color?: string;
  registration_city?: string;
  features?: string[];
  tone?: 'luxury' | 'professional' | 'casual';
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  let spec: VehicleSpec;
  try {
    spec = await req.json();
    if (!spec.make || !spec.model || !spec.year) {
      throw new Error('make, model, year are required');
    }
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const apiKey = Deno.env.get('INTEGRATIONS_API_KEY');
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Server configuration error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const tone = spec.tone ?? 'professional';
  const toneGuide = tone === 'luxury'
    ? 'Write in a refined, aspirational tone that highlights exclusivity and premium quality. Use evocative language suited to high-end automotive marketing.'
    : tone === 'casual'
      ? 'Write in a friendly, approachable tone that speaks directly to everyday buyers.'
      : 'Write in a clear, professional tone that is informative and trustworthy.';

  const prompt = `You are an expert automotive copywriter for a premium Pakistani car marketplace. Generate a compelling vehicle listing description.

Vehicle specifications:
- Make: ${spec.make}
- Model: ${spec.model}
- Year: ${spec.year}
${spec.mileage ? `- Mileage: ${Number(spec.mileage).toLocaleString()} km` : ''}
${spec.price ? `- Price: PKR ${Number(spec.price).toLocaleString()}` : ''}
${spec.condition ? `- Condition: ${spec.condition}` : ''}
${spec.fuel_type ? `- Fuel Type: ${spec.fuel_type}` : ''}
${spec.transmission ? `- Transmission: ${spec.transmission}` : ''}
${spec.body_type ? `- Body Type: ${spec.body_type}` : ''}
${spec.engine_size ? `- Engine: ${spec.engine_size}` : ''}
${spec.color ? `- Color: ${spec.color}` : ''}
${spec.registration_city ? `- Registered in: ${spec.registration_city}` : ''}
${spec.features?.length ? `- Notable Features: ${spec.features.join(', ')}` : ''}

Tone: ${toneGuide}

Instructions:
- Write 3-4 paragraphs (150-200 words total)
- Open with an engaging hook
- Highlight key selling points and specifications
- Mention the Pakistani market context where relevant (fuel economy, reliability for local roads, etc.)
- Close with a call-to-action encouraging the buyer to enquire or schedule a viewing
- Do NOT include the price in the description
- Output plain text only, no markdown headings or bullet points`;

  const body = JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
  });

  try {
    const upstream = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Gateway-Authorization': `Bearer ${apiKey}`,
      },
      body,
      signal: AbortSignal.timeout(90_000),
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      return new Response(JSON.stringify({ error: errText }), {
        status: upstream.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Stream SSE through — read, extract text, return as JSON response
    const reader = upstream.body!.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let fullText = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const dataStr = line.slice(5).trim();
        if (!dataStr || dataStr === '[DONE]') continue;
        try {
          const frame = JSON.parse(dataStr);
          const text = frame?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) fullText += text;
        } catch { /* skip partial frames */ }
      }
    }

    return new Response(JSON.stringify({ description: fullText.trim() }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
