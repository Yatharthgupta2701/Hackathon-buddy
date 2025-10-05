const { z } = require("zod");
const { ChatGoogleGenerativeAI } = require("@langchain/google-genai");
const { ChatPromptTemplate } = require("@langchain/core/prompts");
const { StructuredOutputParser } = require("@langchain/core/output_parsers");

// Initialize the model
const model = new ChatGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_API_KEY,
    model: "gemini-2.5-flash",
    temperature: 0.8,
});

// --- UPDATED ZOD SCHEMA FOR THE NEW CARD LAYOUT ---
const parser = StructuredOutputParser.fromZodSchema(
  z.object({
    ideas: z.array(z.object({
        title: z.string().describe("A creative and catchy title for the hackathon project."),
        functionality: z.array(z.string()).length(4).describe("An array of exactly 4 brief bullet points describing the project's core functionality."),
        targetAudience: z.string().describe("A brief description of the primary target audience for this project."),
        difficulty: z.enum(["Simple", "Intermediate", "Advanced"]).describe("The estimated difficulty level to implement this project in a hackathon."),
    })).describe("An array of 4 unique and practical hackathon project ideas, with a specific difficulty mix.")
  })
);

const formatInstructions = parser.getFormatInstructions();

// --- UPDATED PROMPT WITH NEW REQUIREMENTS ---
const prompt = ChatPromptTemplate.fromTemplate(`
    You are a world-class AI brainstormer for hackathons, specializing in innovative and practical ideas.

    **User Input:**
    Problem Statement: {problemStatement}
    Rough Idea: {solution}
    Team Skills: {skills}

    **Your Task:**
    Generate exactly FOUR (4) unique and distinct project ideas. It is crucial that you provide a specific mix of difficulties:
    - One (1) idea with a "Simple" difficulty.
    - Two (2) ideas with an "Intermediate" difficulty.
    - One (1) idea with an "Advanced" difficulty.

    For EACH of the four ideas, provide the following details:
    1.  A creative title.
    2.  Exactly four brief bullet points about the project's core functionality.
    3.  A description of the target audience.
    4.  The difficulty level ("Simple", "Intermediate", or "Advanced").

    The ideas must be suitable for a hackathon and have real-world usability. Ensure your output strictly follows the requested format.

    {formatInstructions}
`);

const ideaChain = prompt.pipe(model).pipe(parser);

const generateIdea = async (problemStatement, solution, team) => {
    const skills = team.map(member => member.skills).join(', ');
    const response = await ideaChain.invoke({
        problemStatement,
        solution,
        skills,
        formatInstructions: formatInstructions,
    });
    // The AI might occasionally fail to follow the difficulty distribution perfectly.
    // For a production app, you might add logic here to validate and even re-run the call if needed.
    // For this context, we'll trust the model's output.
    return response;
};

module.exports = { generateIdea };
