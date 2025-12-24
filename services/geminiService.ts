
import { GoogleGenAI, Type } from "@google/genai";
import { Product } from "../types";

export const identifyProductsInFrame = async (base64Image: string): Promise<Product[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `Act as an elite AI Shopping and Travel Assistant specializing in the Indian market. 
  Analyze this video frame and identify:
  1. Fashion, accessories, or tech items.
  2. Famous landmarks, tourist attractions, or cities.
  
  For each detected ITEM:
  - Calculate a precise normalized bounding box [ymin, xmin, ymax, xmax] as percentages (0-100).
  - Search for current market price in Indian Rupees (₹) across major Indian retailers.
  - Flag the lowest price as 'isBestValue: true'.
  
  For each detected TOURIST PLACE/LANDMARK:
  - Calculate a bounding box for the landmark.
  - In the 'description', provide a brief "Recommended 1-Day Trip Plan" or "Best Time to Visit".
  - In the 'price', provide the typical entry fee or a starting "Trip Package" price in ₹.
  - In 'options', provide ticket booking platforms (e.g., MakeMyTrip, Cleartrip, TripAdvisor, Klook, Yatra) with their current prices.
  - Set 'category' to "Travel" or "Tourism".
  - Set 'qualityRating' based on the destination's popularity (e.g., "Must Visit", "Highly Rated").
  
  IMPORTANT: All prices MUST be returned as strings starting with the ₹ symbol.
  Return ONLY a valid JSON array of objects fitting the specified schema.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              category: { type: Type.STRING },
              description: { type: Type.STRING },
              price: { type: Type.STRING, description: "Typical retail price or entry fee in INR with ₹ symbol" },
              qualityRating: { 
                type: Type.STRING, 
                description: "e.g., Premium, Must Visit, Highly Rated, Budget Friendly"
              },
              boundingBox: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.NUMBER, description: "Left position %" },
                  y: { type: Type.NUMBER, description: "Top position %" },
                  width: { type: Type.NUMBER, description: "Width %" },
                  height: { type: Type.NUMBER, description: "Height %" }
                },
                required: ["x", "y", "width", "height"]
              },
              options: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    storeName: { type: Type.STRING },
                    price: { type: Type.STRING, description: "Price at this store/platform in INR with ₹ symbol" },
                    isBestValue: { type: Type.BOOLEAN }
                  },
                  required: ["storeName", "price", "isBestValue"]
                }
              }
            },
            required: ["name", "category", "description", "price", "qualityRating", "boundingBox", "options"]
          }
        }
      }
    });

    const results = JSON.parse(response.text || "[]");
    
    return results.map((item: any, index: number) => ({
      ...item,
      id: `prod-${Date.now()}-${index}`,
      options: item.options.map((opt: any) => ({
        ...opt,
        url: getStoreUrl(opt.storeName, item.name, item.category)
      }))
    }));

  } catch (error) {
    console.error("AI Shopping/Travel Scan Error:", error);
    throw error;
  }
};

const getStoreUrl = (store: string, productName: string, category: string): string => {
  const query = encodeURIComponent(productName);
  const s = store.toLowerCase();
  
  // Travel Specific Redirects
  if (category.toLowerCase().includes('travel') || category.toLowerCase().includes('tourism')) {
    if (s.includes('makemytrip')) return `https://www.makemytrip.com/hotels/hotel-listing/?city=${query}`;
    if (s.includes('klook')) return `https://www.klook.com/en-IN/search?query=${query}`;
    if (s.includes('tripadvisor')) return `https://www.tripadvisor.in/Search?q=${query}`;
    if (s.includes('cleartrip')) return `https://www.cleartrip.com/hotels/results?city=${query}`;
    if (s.includes('yatra')) return `https://www.yatra.com/hotels/hotels-in-${query}`;
    return `https://www.google.com/search?q=book+tickets+for+${query}+on+${encodeURIComponent(store)}`;
  }

  // Shopping Specific Redirects
  if (s.includes('amazon')) return `https://www.amazon.in/s?k=${query}`;
  if (s.includes('flipkart')) return `https://www.flipkart.com/search?q=${query}`;
  if (s.includes('myntra')) return `https://www.myntra.com/${query}`;
  if (s.includes('ajio')) return `https://www.ajio.com/search/?text=${query}`;
  if (s.includes('reliance')) return `https://www.reliancedigital.in/search?q=${query}`;
  if (s.includes('tata')) return `https://www.tatacliq.com/search/?searchCategory=all&text=${query}`;
  
  return `https://www.google.com/search?q=${query}+price+in+india+at+${encodeURIComponent(store)}`;
};
