import { GoogleGenAI, Type, Modality } from '@google/genai';
import type { Story } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const storySchema = {
    type: Type.OBJECT,
    properties: {
        titulo: {
            type: Type.STRING,
            description: "Un título creativo y atractivo para la historia."
        },
        contenido: {
            type: Type.STRING,
            description: "El contenido de la historia, de 2 a 4 párrafos de longitud."
        },
        bibliografia: {
            type: Type.STRING,
            description: "Una breve lista de 1 o 2 fuentes o historiadores consultados para la historia. Por ejemplo: 'Basado en la obra de Felipe Pigna'."
        },
        promptImagen: {
            type: Type.STRING,
            description: "Un prompt conciso en inglés para un generador de imágenes de IA, si una imagen es apropiada y puede enriquecer la historia. Si no es necesaria, debe ser una cadena vacía. Ejemplo: 'A photorealistic painting of the May Revolution in Buenos Aires, 1810.'"
        }
    },
    required: ["titulo", "contenido", "bibliografia", "promptImagen"],
};

const generateImage = async (prompt: string): Promise<string | undefined> => {
    if (!prompt || prompt.trim() === "") return undefined;
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: prompt }] },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                const base64ImageBytes: string = part.inlineData.data;
                return `data:image/png;base64,${base64ImageBytes}`;
            }
        }
        return undefined;
    } catch (error) {
        console.error("Error generating image:", error);
        return undefined; // Don't block story for image failure
    }
};

export const generateStory = async (): Promise<Omit<Story, 'date'> | null> => {
    try {
        const prompt = `Cuéntame una breve historia sobre un evento, personaje o anécdota poco conocida de la historia argentina.
        Basa la mayor parte de las historias en la obra de historiadores como: Felix Luna, Arturo Jauretche, Jose María Rosa, Fermín Chavez, Felipe Pigna, Pacho O'Donnell, Vicente Sierra, Julio Irazusta, Raul Scalabrini Ortíz, Enrique Diaz Araujo, Marcelo Gullo, Diego Mazzieri, o Maria Saenz Quesada. Puedes recurrir a otros historiadores, pero prioriza a los mencionados.
        La historia debe ser interesante, concisa y adecuada para una audiencia general.
        No repitas temas comunes como la biografía de San Martín o la Revolución de Mayo, busca hechos más específicos o curiosos.
        La historia debe estar en español.
        Al final, incluye una breve bibliografía consultada.
        Decide si una imagen podría enriquecer esta historia. Si es así, crea un prompt para un generador de imágenes.
        Devuelve la respuesta únicamente en formato JSON, siguiendo el esquema provisto.`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-pro",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: storySchema,
                temperature: 0.8,
            },
        });
        
        const text = response.text.trim();
        const storyData = JSON.parse(text);

        const imageUrl = await generateImage(storyData.promptImagen);

        return {
            titulo: storyData.titulo,
            contenido: storyData.contenido,
            bibliografia: storyData.bibliografia,
            imagenUrl: imageUrl,
        };

    } catch (error) {
        console.error("Error generating story from Gemini:", error);
        throw new Error("No se pudo conectar con el servicio de IA para generar la historia.");
    }
};

export const generateSpeech = async (text: string): Promise<string> => {
    try {
        const prompt = `Narra el siguiente texto con un tono claro y atractivo, como un narrador de documentales. Hazlo con acento español rioplatense (Argentina):
        "${text}"`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: prompt }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });
        
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
            throw new Error("No audio data received from API.");
        }

        return base64Audio;
    } catch (error) {
        console.error("Error generating speech from Gemini:", error);
        throw new Error("No se pudo conectar con el servicio de IA para generar el audio.");
    }
};