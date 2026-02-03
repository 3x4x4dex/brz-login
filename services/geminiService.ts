
import { GoogleGenAI, Type } from "@google/genai";
import { ClientData } from "../types";

export const generateEconomicReport = async (data: ClientData[]) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const prompt = `Analise os dados financeiros reais da cidade BRz Roleplay vindos da tabela 'bank_clients'. Aqui está a lista da elite bancária (Top 20):
  ${JSON.stringify(data.map(c => ({ player: c.user, fortune: c.rus })))}
  
  Crie um comentário breve e luxuoso (estilo Forbes) sobre a economia da cidade. 
  Fale sobre quem são os novos magnatas dominando os saldos em 'Rus'.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "Resumo sofisticado da economia." },
            topTrend: { type: Type.STRING, description: "Tendência observada nos saldos bancários." },
            inequalityScore: { type: Type.STRING, description: "Status de concentração de riqueza." }
          },
          required: ["summary", "topTrend", "inequalityScore"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini Error:", error);
    return {
      summary: "Os saldos em Rus na bank_clients revelam uma nova casta de magnatas em BRz RP.",
      topTrend: "Acúmulo agressivo de capital bancário.",
      inequalityScore: "Elite Financeira Consolidada"
    };
  }
};
