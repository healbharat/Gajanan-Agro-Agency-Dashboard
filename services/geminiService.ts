

import { GoogleGenAI, Chat, GenerateContentResponse, Type } from "@google/genai";
import { Product, Invoice, PriceSuggestion } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  // This is a fallback for development and will show an alert.
  // In a real production environment, the key would be set.
  console.error("API_KEY is not set. Please set the API_KEY environment variable.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

let chat: Chat | null = null;

function getChatInstance(): Chat {
    if (!chat) {
        chat = ai.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: 'You are a friendly and knowledgeable agricultural expert for an Indian farming context. Provide concise, practical advice on crops, fertilizers, pesticides, and modern farming techniques. Answer in simple language. If asked about something non-agricultural, politely decline.',
            },
        });
    }
    return chat;
}


export const streamAgriAdvice = async (message: string) => {
    const chatInstance = getChatInstance();
    try {
        const result = await chatInstance.sendMessageStream({ message });
        return result;
    } catch (error) {
        console.error("Error streaming agri advice:", error);
        throw new Error("Failed to get advice from AI. Please check your API key and network connection.");
    }
};

export const getStockRecommendation = async (products: Product[] | undefined): Promise<string> => {
    try {
        if (!products || products.length === 0) {
            return "No product data available to analyze. Please add products to the inventory first.";
        }

        const lowStockProducts = products.filter(p => p.stock <= p.lowStockThreshold);
        if (lowStockProducts.length === 0) {
            return "All products are well-stocked. No immediate recommendations.";
        }
        
        const prompt = `
            As an inventory manager for an agricultural supply shop in India, analyze the following low-stock products and provide a brief, actionable recommendation on what to reorder. Prioritize items that are critical for common farming seasons.

            Current Low-Stock Inventory:
            ${lowStockProducts.map(p => `- ${p.name} (Category: ${p.category}, Stock: ${p.stock}, Threshold: ${p.lowStockThreshold})`).join('\n')}

            Provide a short, bulleted list of your top 3 reordering priorities and a brief justification for each. The response should be plain text.
        `;

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error("Error getting stock recommendation:", error);
        throw new Error("Failed to generate stock recommendation. Please check your API key.");
    }
};

export const suggestProductPrice = async (product: Product, allInvoices: Invoice[] | undefined): Promise<PriceSuggestion> => {
    if (!product) {
        throw new Error("Product information is missing.");
    }
    if (!allInvoices) {
        throw new Error("Historical sales data is not available.");
    }

    const historicalSales = allInvoices
        .flatMap(invoice => invoice.items.map(item => ({ ...item, date: invoice.date })))
        .filter(item => item.productId === product.id)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 10); // Get last 10 sales

    const prompt = `
        As a pricing expert for an agricultural supply shop in India, suggest a competitive selling price for the following product.
        
        Consider these factors:
        1.  The product's base price.
        2.  Its current stock level relative to its low-stock threshold. A lower stock might justify a slightly higher price if demand is consistent.
        3.  Recent historical sales prices for the same product.

        Product Details:
        - Name: ${product.name}
        - Category: ${product.category}
        - Current Stock: ${product.stock} units
        - Low Stock Threshold: ${product.lowStockThreshold} units
        - Current Base Price: ₹${product.price}

        Recent Sales History (last 10 transactions):
        ${historicalSales.length > 0 ? historicalSales.map(sale => `- Sold for ₹${sale.price} on ${new Date(sale.date).toLocaleDateString()}`).join('\n') : "No recent sales data available."}

        Based on your analysis, provide a suggested price and a brief reasoning.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        suggestedPrice: {
                            type: Type.NUMBER,
                            description: "The suggested selling price for the product."
                        },
                        reasoning: {
                            type: Type.STRING,
                            description: "A brief explanation for the suggested price."
                        }
                    },
                    required: ["suggestedPrice", "reasoning"]
                },
            },
        });

        const jsonStr = response.text.trim();
        const parsedResponse = JSON.parse(jsonStr);

        if (typeof parsedResponse.suggestedPrice !== 'number' || typeof parsedResponse.reasoning !== 'string') {
            throw new Error("AI response did not match the expected format.");
        }

        return parsedResponse;

    } catch (error) {
        console.error("Error getting price suggestion:", error);
        throw new Error("Failed to generate a price suggestion. Please check your API key and network.");
    }
};
