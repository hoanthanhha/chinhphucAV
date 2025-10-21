import { GoogleGenAI, Type, Modality } from "@google/genai";
import type { MCQQuestion, ListeningQuestion } from '../types';
import { QuestionType, Topic } from '../types';

// Ensure the API_KEY is available in the environment
if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const levelDescriptions: { [key: number]: string } = {
  1: "beginner (A2 CEFR), focusing on present simple tense and basic daily vocabulary.",
  2: "elementary (A2/B1 CEFR), focusing on past simple tense and common phrasal verbs.",
  3: "intermediate (B1 CEFR), with questions on future tenses and conditional sentences (type 1).",
  4: "upper-intermediate (B2 CEFR), covering perfect tenses and idiomatic expressions.",
  5: "advanced (C1 CEFR), with complex sentence structures and nuanced vocabulary."
};

const mcqSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING, description: "The question text." },
      options: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "An array of 4 possible answers."
      },
      answer: { type: Type.STRING, description: "The correct answer, which must be one of the options." },
      topic: { type: Type.STRING, description: "The topic of the question, must be either 'Grammar' or 'Vocabulary'."}
    },
    required: ["question", "options", "answer", "topic"]
  }
};

export async function generateMCQQuestions(level: number): Promise<MCQQuestion[]> {
  const levelDesc = levelDescriptions[level] || levelDescriptions[1];
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate 3 unique multiple-choice English questions suitable for a Vietnamese high school student at the ${levelDesc} level. For each question, specify its topic: either "Grammar" or "Vocabulary". Return the response as a valid JSON array.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: mcqSchema,
      },
    });
    
    let jsonStr = response.text.trim();
    const questions = JSON.parse(jsonStr);

    return questions.map((q: any) => ({ 
        ...q, 
        type: QuestionType.MCQ,
        topic: q.topic === 'Grammar' ? Topic.GRAMMAR : Topic.VOCABULARY 
    }));
  } catch (error) {
    console.error("Error generating MCQ questions:", error);
    // Fallback to mock data in case of API error
    return [
      {
        question: "I am very interested ___ learning more about history.",
        options: ["in", "on", "at", "with"],
        answer: "in",
        type: QuestionType.MCQ,
        topic: Topic.GRAMMAR,
      },
      {
        question: "If you ___ harder, you will pass the exam.",
        options: ["study", "studies", "studied", "studying"],
        answer: "study",
        type: QuestionType.MCQ,
        topic: Topic.VOCABULARY,
      },
    ];
  }
}


export async function generateListeningQuestion(level: number): Promise<ListeningQuestion> {
    const levelDesc = levelDescriptions[level] || levelDescriptions[1];

    try {
        // 1. Generate dialogue text
        const dialogueResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Create a short, engaging dialogue (around 50-70 words) between two friends. The language should be suitable for a Vietnamese high school English learner at the ${levelDesc} level. Just provide the dialogue text, nothing else.`,
        });
        const audioText = dialogueResponse.text;

        // 2. Generate comprehension question based on the dialogue
        const questionResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Based on the following dialogue: "${audioText}", create one multiple-choice comprehension question with four options to test understanding of the main idea. Return as a JSON object.`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        question: { type: Type.STRING },
                        options: { type: Type.ARRAY, items: { type: Type.STRING } },
                        answer: { type: Type.STRING }
                    },
                    required: ["question", "options", "answer"]
                }
            }
        });
        
        let jsonStr = questionResponse.text.trim();
        const questionData = JSON.parse(jsonStr);

        return {
            ...questionData,
            audioText: audioText,
            type: QuestionType.LISTENING,
            topic: Topic.LISTENING,
        };

    } catch (error) {
        console.error("Error generating listening question:", error);
        // Fallback
        return {
            question: "What are they mainly discussing?",
            options: ["Their homework", "A weekend plan", "A movie", "Their favorite food"],
            answer: "A weekend plan",
            audioText: "Hey Minh, are you free this Saturday? I was thinking we could go to the new water park. It's supposed to be amazing! Sounds great, An! What time should we meet?",
            type: QuestionType.LISTENING,
            topic: Topic.LISTENING
        };
    }
}


export async function generateExplanation(question: string, userAnswer: string, correctAnswer: string): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `A student answered a question.
        Question: "${question}"
        Their answer: "${userAnswer}"
        Correct answer: "${correctAnswer}"
        Explain in Vietnamese, in a concise and encouraging tone suitable for a high school student, why their answer is incorrect and why the correct answer is right. Focus on the specific grammar rule or vocabulary definition involved. Start the explanation with a positive remark like "Một nỗ lực rất tốt! Cùng xem lại nhé:"`,
    });
    return response.text;
  } catch (error) {
    console.error("Error generating explanation:", error);
    return `Câu trả lời đúng là "${correctAnswer}". Hãy tiếp tục cố gắng nhé!`;
  }
}

export async function generateAudio(text: string): Promise<string> {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: 'Puck' }, // A friendly male voice
                    },
                },
            },
        });
        
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
            throw new Error("No audio data returned from API.");
        }
        // Fix: Return raw base64 audio data instead of a data URI. The API returns raw PCM data which cannot be played directly in an <audio> tag.
        return base64Audio;
    } catch (error) {
        console.error("Error generating audio:", error);
        return "";
    }
}
