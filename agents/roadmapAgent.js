const { z } = require("zod");
const { ChatGoogleGenerativeAI } = require("@langchain/google-genai");
const { ChatPromptTemplate } = require("@langchain/core/prompts");
const { StructuredOutputParser, OutputFixingParser } = require("@langchain/core/output_parsers");

const model = new ChatGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_API_KEY,
    model: "gemini-2.5-flash",
    temperature: 0.4,
});

// Zod schema for the final, detailed roadmap (unchanged)
const parser = StructuredOutputParser.fromZodSchema(
  z.object({
    projectName: z.string().describe("The name of the project."),
    setupSteps: z.array(z.string()).describe("A list of initial setup and installation commands for the chosen stack."),
    featurePlan: z.array(z.object({
        feature: z.string().describe("The name of a core feature."),
        implementationSteps: z.array(z.string()).describe("A list of actionable steps to build this feature."),
        codeSnippets: z.array(z.object({
            description: z.string().describe("A brief description of what the code does."),
            language: z.string().describe("The programming language of the snippet (e.g., 'javascript', 'python')."),
            code: z.string().describe("A relevant code snippet."),
        })).optional().describe("Optional: Useful code snippets for the feature."),
    })).describe("A step-by-step plan to build the project's core features."),
    nextSteps: z.array(z.string()).describe("Suggestions for what to do after completing the initial roadmap.")
  })
);

const formatInstructions = parser.getFormatInstructions();

// Prompt to generate the final roadmap (unchanged)
const prompt = ChatPromptTemplate.fromTemplate(`
    You are a senior software engineer acting as a 10x developer mentor for a hackathon team.

    **Project Context:**
    - Project Idea: {ideaTitle}
    - Core Functionality: {ideaDescription}
    - Team's Skills: {skills}

    **Chosen Technology Stack:**
    - Frontend: {frontend}
    - Backend: {backend}
    - Database: {database}
    - Deployment: {deployment}

    **Your Task:**
    Create a detailed, step-by-step project roadmap to help the team build a minimum viable product (MVP) during the hackathon. The plan must be clear, concise, and highly actionable. Provide code snippets where helpful.

    {formatInstructions}
`);

// *** NEW: Create a chain that gets the raw text output, NOT one that parses immediately ***
const roadmapChain = prompt.pipe(model);

const generateRoadmap = async (userInput, selectedIdea, chosenStack) => {
    const skills = userInput.team.map(member => member.skills).join(', ');

    const response = await roadmapChain.invoke({
        ideaTitle: selectedIdea.title,
        ideaDescription: selectedIdea.description,
        skills: skills,
        frontend: chosenStack.frontend.tech,
        backend: chosenStack.backend.tech,
        database: chosenStack.database.tech,
        deployment: chosenStack.deployment.tech,
        formatInstructions: formatInstructions,
    });

    // *** NEW: Add a cleaning step before parsing ***
    const rawContent = response.content;
    
    // Attempt to find and extract the JSON block from markdown
    const jsonMatch = rawContent.match(/```(json)?([\s\S]*?)```/);
    let jsonString = rawContent;
    if (jsonMatch && jsonMatch[2]) {
        jsonString = jsonMatch[2].trim();
    }

    try {
        // Attempt to parse the cleaned (or original) string
        return await parser.parse(jsonString);
    } catch (e) {
        console.error("Initial parsing failed. Attempting to fix with OutputFixingParser.", e);
        // As a fallback, use a parser that can try to fix broken JSON
        const fixParser = OutputFixingParser.fromLLM(model, parser);
        const fixedResult = await fixParser.invoke(rawContent);
        return fixedResult;
    }
};

module.exports = { generateRoadmap };

