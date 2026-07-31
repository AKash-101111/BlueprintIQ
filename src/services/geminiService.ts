import { MOCK_MATERIALS, MOCK_COST_CATEGORIES, MOCK_TIMELINE } from '../mockData';

export interface GeminiAnalysisResult {
  projectName: string;
  builtUpArea: number;
  floors: number;
  confidenceScore: number;
  rooms: { name: string; count: number; area: string }[];
  materials: { category: string; name: string; quantity: number; unit: string; rate: number; cost: number }[];
  costs: { name: string; cost: number; percentage: number; color: string }[];
  sustainability: {
    greenScore: number;
    solarReady: string;
    carbonFootprint: number;
    rainwaterHarvesting: string;
    ecoMaterialsPercent: number;
    energyRating: string;
  };
  timeline: { name: string; startMonth: number; duration: number; progress: number }[];
  recommendations: string;
}

export async function analyzeBlueprintWithGemini(
  fileBase64: string | null,
  fileName: string,
  userRole: string,
  apiKey: string | null
): Promise<GeminiAnalysisResult> {
  // If no API Key, return simulated dynamic response
  if (!apiKey || apiKey.trim() === '' || !fileBase64) {
    return simulateAnalysis(fileName, userRole);
  }

  try {
    // Extract base64 payload
    const base64Data = fileBase64.split(',')[1] || fileBase64;
    const mimeType = fileBase64.split(';')[0].split(':')[1] || 'image/png';

    const prompt = `
      You are BlueprintIQ, an AI Construction Intelligence Platform.
      Analyze this blueprint / floor plan image and generate construction intelligence.
      
      Respond STRICTLY in JSON format matching this schema:
      {
        "projectName": "Give a professional name based on file name",
        "builtUpArea": 2800, // estimated square feet
        "floors": 2, // number of levels
        "confidenceScore": 95, // percentage 0-100
        "rooms": [
          { "name": "Living Room", "count": 1, "area": "400 sq ft" }
        ],
        "materials": [
          { "category": "Structure", "name": "Cement (OPC)", "quantity": 800, "unit": "Bags", "rate": 8.5, "cost": 6800 }
        ],
        "costs": [
          { "name": "Foundation", "cost": 15000, "percentage": 15, "color": "#FF6B35" }
        ],
        "sustainability": {
          "greenScore": 85,
          "solarReady": "High (10 kW)",
          "carbonFootprint": 12.5,
          "rainwaterHarvesting": "Yes",
          "ecoMaterialsPercent": 40,
          "energyRating": "A++"
        },
        "timeline": [
          { "name": "Foundation Pouring", "startMonth": 0, "duration": 2, "progress": 0 }
        ],
        "recommendations": "Detailed recommendation on structure efficiency, solar panels, and material substitution."
      }

      Focus estimates on typical structural engineering rules for a ${userRole} role.
      Calculate reasonable material quantities for the estimated built-up area.
    `;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API Error: Status ${response.status}`);
    }

    const data = await response.json();
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!responseText) {
      throw new Error('Empty response from Gemini API');
    }

    return JSON.parse(responseText.trim()) as GeminiAnalysisResult;
  } catch (error) {
    console.error('Failed to run Gemini analysis:', error);
    // Graceful fallback to simulator on error
    return simulateAnalysis(fileName, userRole);
  }
}

function simulateAnalysis(fileName: string, userRole: string): Promise<GeminiAnalysisResult> {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Create random variance for realistic mock responses
      const variance = 0.9 + Math.random() * 0.2; // +/- 10%
      const cleanedName = fileName.split('.')[0].replace(/[-_]/g, ' ');
      const formattedName = cleanedName.charAt(0).toUpperCase() + cleanedName.slice(1) + ' Design';
      
      const area = Math.round(2200 * variance);
      const builtUpArea = Math.round(area * 1.25);
      const floors = Math.random() > 0.4 ? 2 : 1;
      const confidence = Math.round(90 + Math.random() * 9);

      // Scale materials based on area
      const baseMaterials = MOCK_MATERIALS['proj-1'];
      const materials = baseMaterials.map(m => {
        const qty = Math.round(m.quantity * variance);
        const cost = Math.round(qty * m.rate);
        return { ...m, quantity: qty, cost };
      });

      const totalCost = materials.reduce((acc, curr) => acc + curr.cost, 0);

      // Re-distribute costs
      const baseCosts = MOCK_COST_CATEGORIES['proj-1'];
      const costs = baseCosts.map(c => {
        const costVal = Math.round((totalCost * c.percentage) / 100);
        return { ...c, cost: costVal };
      });

      const timeline = MOCK_TIMELINE['proj-1'].map(t => ({
        name: t.name,
        startMonth: t.startMonth,
        duration: t.duration,
        progress: 0
      }));

      resolve({
        projectName: formattedName,
        builtUpArea,
        floors,
        confidenceScore: confidence,
        rooms: [
          { name: 'Living Room', count: 1, area: `${Math.round(400 * variance)} sq ft` },
          { name: 'Bedrooms', count: floors === 2 ? 3 : 2, area: `${Math.round(600 * variance)} sq ft total` },
          { name: 'Bathrooms', count: floors === 2 ? 2.5 : 2, area: `${Math.round(200 * variance)} sq ft total` },
          { name: 'Kitchen', count: 1, area: `${Math.round(180 * variance)} sq ft` },
          { name: 'Balcony', count: floors === 2 ? 2 : 0, area: `${Math.round(120 * variance)} sq ft` },
          { name: 'Parking (Garage)', count: 1, area: `${Math.round(350 * variance)} sq ft` }
        ],
        materials,
        costs,
        sustainability: {
          greenScore: Math.round(75 + Math.random() * 20),
          solarReady: Math.random() > 0.5 ? 'High (8 kW potential)' : 'Medium (5 kW potential)',
          carbonFootprint: parseFloat((12.4 * variance).toFixed(1)),
          rainwaterHarvesting: Math.random() > 0.3 ? 'Yes' : 'No',
          ecoMaterialsPercent: Math.round(30 + Math.random() * 25),
          energyRating: Math.random() > 0.5 ? 'A++' : 'A+'
        },
        timeline,
        recommendations: `Highly efficient floor design for a ${userRole}. We recommend using AAC blocks instead of Red Clay bricks to reduce structure weight by 10% and cost by 6%. Solar readiness is optimal for a South-facing rooftop array.`
      });
    }, 2000); // 2 seconds simulated delay
  }
  );
}

export async function askFloatingAssistant(
  message: string,
  contextData: any,
  apiKey: string | null
): Promise<string> {
  if (!apiKey || apiKey.trim() === '') {
    // Return local keyword matches
    const lowercaseMsg = message.toLowerCase();
    const match = mockChatReply(lowercaseMsg);
    return new Promise((resolve) => setTimeout(() => resolve(match), 1000));
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
    const contextPrompt = `
      You are BlueprintIQ's built-in Construction & Estimation Copilot.
      Help the user with design suggestions, material counts, pricing formulas, timelines, and sustainability metrics.
      Current context data: ${JSON.stringify(contextData)}
      Keep responses brief, professional, and actionable. Avoid markup tags other than bolding.
      User's query: ${message}
    `;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: contextPrompt }] }]
      }),
    });

    if (!response.ok) {
      throw new Error('Gemini API Error');
    }

    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "I'm processing the structural plans. Let me know what specific calculations you need.";
  } catch (error) {
    return mockChatReply(message.toLowerCase());
  }
}

function mockChatReply(msg: string): string {
  if (msg.includes('cement') || msg.includes('concrete') || msg.includes('brick') || msg.includes('material')) {
    return "For typical residential layouts, cement is estimated at 0.4 bags/sq.ft. For 2,400 sq.ft, this is around 850 bags. Let me know if you would like to test fly-ash bricks or aerated concrete blocks for better insulation.";
  }
  if (msg.includes('cost') || msg.includes('budget') || msg.includes('expensive') || msg.includes('price')) {
    return "Foundation and structural masonry represent roughly 48% of total expenditures. We can cut finishes cost by 12% if we source double-glazed UPVC windows from local eco-distributors.";
  }
  if (msg.includes('solar') || msg.includes('green') || msg.includes('carbon') || msg.includes('eco')) {
    return "Installing a solar panel grid will cost roughly $6,500 but saves $1,200 annually, resulting in an ROI period of 5.4 years. It will also raise the Green Score to 92/100.";
  }
  return "I am the BlueprintIQ Assistant. I can help estimate materials (bricks, steel, concrete), analyze construction scheduling, review costs, and evaluate solar potential. Try asking: 'How many cement bags do we need?' or 'How can I lower structural costs?'";
}
