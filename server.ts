import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());

const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

// API routes
app.post('/api/ai/insights', async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({ error: 'Gemini API key not configured' });
    }
    const { orders, inventory, finances, recipes } = req.body;
    const prompt = `You are a helpful business advisor for "Dzyn Cakes", a bakery in Kampala, Uganda, run by an older baker (Mom). 
Analyze this bakery data in Ugandan Shillings (UGX):
- Orders: ${JSON.stringify(orders)}
- Inventory: ${JSON.stringify(inventory)}
- Finances: ${JSON.stringify(finances)}
- Recipes: ${JSON.stringify(recipes)}

Provide 4 short, warm, encouraging, and actionable business insights for Mom in plain English with local Ugandan warmth (e.g. using greetings like "E Ku wummire", mentioning UGX currency, low stock alerts, top selling cakes, unpaid balances). 
Return valid JSON in this format:
{
  "insights": [
    { "title": "...", "description": "...", "type": "success|warning|info" }
  ]
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    const result = JSON.parse(response.text || '{}');
    res.json(result);
  } catch (err: any) {
    console.error('AI Insights Error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate insights' });
  }
});

app.post('/api/ai/parse-whatsapp', async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({ error: 'Gemini API key not configured' });
    }
    const { text } = req.body;
    const prompt = `Extract cake order details from this WhatsApp message text:
"${text}"

Extract and return valid JSON with these fields:
{
  "customerName": "string or Customer",
  "phone": "string",
  "productName": "string (e.g. Vanilla Birthday Cake)",
  "size": "string (e.g. 10 inch, 2 Tier)",
  "flavor": "string (e.g. Chocolate & Vanilla)",
  "quantity": number,
  "customization": "string",
  "orderDate": "YYYY-MM-DD",
  "deliveryDate": "YYYY-MM-DD",
  "totalPrice": number (in UGX),
  "depositPaid": number (in UGX, default 0),
  "status": "Pending"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    const result = JSON.parse(response.text || '{}');
    res.json(result);
  } catch (err: any) {
    console.error('WhatsApp Parse Error:', err);
    res.status(500).json({ error: err.message || 'Failed to parse WhatsApp order' });
  }
});

app.post('/api/ai/recipe-cost', async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({ error: 'Gemini API key not configured' });
    }
    const { recipeName, ingredients, laborMinutes, overheadUGX } = req.body;
    const prompt = `Calculate the total cost, suggested retail price (with 50% markup), and profit margin for this Ugandan bakery recipe at Dzyn Cakes:
Recipe: ${recipeName}
Ingredients & Costs: ${JSON.stringify(ingredients)}
Labor minutes: ${laborMinutes} (at 5000 UGX/hour labor rate)
Overhead allocation: ${overheadUGX} UGX

Return valid JSON:
{
  "totalIngredientCost": number,
  "laborCost": number,
  "overheadCost": number,
  "totalCost": number,
  "suggestedRetailPrice": number,
  "estimatedProfit": number,
  "profitMarginPercent": number,
  "advice": "short encouraging note for Mom"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    const result = JSON.parse(response.text || '{}');
    res.json(result);
  } catch (err: any) {
    console.error('Recipe Cost Error:', err);
    res.status(500).json({ error: err.message || 'Failed to calculate recipe cost' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    // Serve the built app (npm run build first). SPA fallback to index.html.
    const dist = path.join(__dirname, 'dist');
    app.use(express.static(dist));
    app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Dzyn Cakes server running at http://localhost:${port}`);
  });
}

startServer();
