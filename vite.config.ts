import { GoogleGenAI } from '@google/genai';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

function careerosGeminiPlugin(env: Record<string, string>): Plugin {
  const serverApiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';

  return {
    name: 'careeros-gemini-proxy',
    configureServer(server) {
      server.middlewares.use('/api/gemini/status', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            configured: Boolean(serverApiKey),
            model: 'gemini-3.5-flash-lite',
          })
        );
      });

      server.middlewares.use('/api/gemini/chat', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });

        req.on('end', async () => {
          res.setHeader('Content-Type', 'application/json');
          try {
            const parsed = JSON.parse(body || '{}') as {
              prompt?: string;
              systemInstruction?: string;
              previousInteractionId?: string;
              model?: string;
              apiKeyOverride?: string;
            };

            const effectiveKey = (parsed.apiKeyOverride || serverApiKey || '').trim();
            if (!effectiveKey) {
              res.statusCode = 400;
              res.end(
                JSON.stringify({
                  error: 'No GEMINI_API_KEY configured on server or provided in Settings.',
                })
              );
              return;
            }

            const client = new GoogleGenAI({ apiKey: effectiveKey });
            const chosenModel = parsed.model || 'gemini-3.5-flash-lite';

            const interaction = await client.interactions.create({
              model: chosenModel,
              system_instruction: parsed.systemInstruction,
              input: parsed.prompt || '',
              ...(parsed.previousInteractionId
                ? { previous_interaction_id: parsed.previousInteractionId }
                : {}),
            });

            res.statusCode = 200;
            res.end(
              JSON.stringify({
                reply: interaction.output_text ?? '',
                interactionId: interaction.id ?? null,
                model: chosenModel,
              })
            );
          } catch (err) {
            const message = err instanceof Error ? err.message : 'Gemini request failed';
            res.statusCode = 502;
            res.end(JSON.stringify({ error: message }));
          }
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss(), careerosGeminiPlugin(env)],
    build: {
      rolldownOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
              return 'vendor-firebase';
            }
            if (id.includes('node_modules/@supabase')) {
              return 'vendor-supabase';
            }
            if (id.includes('node_modules/@google/genai')) {
              return 'vendor-genai';
            }
            if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) {
              return 'vendor-charts';
            }
            return undefined;
          },
        },
      },
    },
  };
});
