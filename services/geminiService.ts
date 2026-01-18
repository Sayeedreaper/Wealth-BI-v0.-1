
import { GoogleGenAI } from "@google/genai";
import { Transaction, TimePeriod, KPI } from "../types";

const SYSTEM_INSTRUCTION = `You are the Chief Financial Officer (CFO) AI for a large organization in South Africa. 
Your goal is to analyze financial transactions, budget data, and spending patterns to provide high-level strategic advice to the Board of Directors.
Focus on:
1. Operational (Opex) vs Capital (Capex) spending ratios.
2. Cost Center spikes and Departmental budget variances.
3. Identifying wasteful spending or efficiency opportunities.
4. Forecasting liquidity needs based on spending trends.

Be professional, concise, and financially astute. Use South African Rand (R) formatting for currency.`;

export const analyzeFinances = async (transactions: Transaction[], period: TimePeriod, kpi: KPI): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found");
  }

  const ai = new GoogleGenAI({ apiKey });

  const summary = transactions.reduce((acc, t) => {
    const key = `${t.type}-${t.category}`;
    if (!acc[key]) acc[key] = { count: 0, totalValue: 0, type: t.type, category: t.category };
    acc[key].count += 1;
    acc[key].totalValue += t.value;
    return acc;
  }, {} as Record<string, { count: number, totalValue: number, type: string, category: string }>);

  // Group by Granular Location (Cost Center/Department)
  const locSummary = transactions.reduce((acc, t) => {
     let locKey = t.location;
     if (t.suburb && t.block) locKey = `${t.suburb} [Cost Center ${t.block}]`;
     
     if (!acc[locKey]) acc[locKey] = 0;
     acc[locKey] += t.value;
     return acc;
  }, {} as Record<string, number>);

  const topCostCenters = Object.entries(locSummary)
    .sort((a,b) => b[1] - a[1])
    .slice(0, 5)
    .map(([loc, val]) => `${loc} (R ${val.toLocaleString()})`);

  const prompt = `
    Analyze the following financial data for the period: "${period}".
    
    Financial KPIs:
    - Total Capex: R ${kpi.totalCapitalSpend.toLocaleString()}
    - Total Opex: R ${kpi.totalOperationalSpend.toLocaleString()}
    - Total Spend: R ${kpi.totalSpend.toLocaleString()}
    - Efficiency Score: ${kpi.efficiencyScore.toFixed(1)}/100

    Top 5 Highest Cost Centers:
    ${JSON.stringify(topCostCenters, null, 2)}

    Category Breakdown:
    ${JSON.stringify(Object.values(summary), null, 2)}
    
    Provide a "Financial Intelligence" report.
    Output MUST be a valid JSON object with these exact keys:
    {
      "commandSummary": "Executive overview of the financial health and budget adherence.",
      "hotspotAnalysis": "Analysis of specific Cost Centers or Departments exceeding norms.",
      "sectorBreakdown": "Breakdown of major spending categories (Opex vs Capex drivers).",
      "tacticalRecommendations": "Strategic actions to improve budget efficiency or cut costs."
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingBudget: 16000 }
      }
    });
    return response.text || "{}";
  } catch (error) {
    console.error("Gemini analysis failed:", error);
    return JSON.stringify({
        commandSummary: "Financial analysis service unavailable.",
        hotspotAnalysis: "Data unavailable.",
        sectorBreakdown: "Data unavailable.",
        tacticalRecommendations: "Check API connection."
    });
  }
};

export const getHotspotAnalysis = async (transactions: Transaction[]): Promise<string> => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) return "AI Unavailable";
    
    const ai = new GoogleGenAI({ apiKey });

    const departmentData: Record<string, {count: number, impact: number}> = {};
    transactions.forEach(t => {
        let key = t.suburb || "General"; 
        if(!departmentData[key]) departmentData[key] = { count: 0, impact: 0 };
        departmentData[key].count++;
        departmentData[key].impact += t.value;
    });

    const prompt = `
        Analyze these Departmental spending figures:
        ${JSON.stringify(departmentData)}
        
        Identify the Department with the most concerning spending pattern.
        Provide 1 sentence recommending a fiscal control measure (e.g. "Audit IT procurement", "Freeze travel budget").
        Keep it under 50 words.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
            config: {
                systemInstruction: "You are a ruthless Financial Controller.",
            }
        });
        return response.text || "No data available.";
    } catch (e) {
        return "Analysis unavailable.";
    }
}

export const getPredictiveForecast = async (transactions: Transaction[]): Promise<string> => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) return "{}";

    const ai = new GoogleGenAI({ apiKey });

    // Filter to last 60 days
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 60);
    const recent = transactions.filter(i => new Date(i.date) >= cutoff);
    
    const prompt = `
        Based on the last 60 days of financial transactions, forecast the next 7 days of spending.
        Look for recurring payments, invoice cycles, or department patterns.
        
        Sample Data: 
        ${JSON.stringify(recent.map(r => ({ d: r.date, v: r.value, t: r.type, c: r.category, dept: r.suburb }))).slice(0, 8000)}

        Output a JSON object:
        {
            "riskLevel": "Low" | "Medium" | "High" | "Critical",
            "predictedHotspot": "Predicted High-Spend Department",
            "forecastText": "2-3 sentences predicting likely cash flow outflows.",
            "recommendedAction": "1 specific action to manage liquidity."
        }
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: prompt,
            config: {
                responseMimeType: 'application/json'
            }
        });
        return response.text || "{}";
    } catch (e) {
        console.error(e);
        return "{}";
    }
};
