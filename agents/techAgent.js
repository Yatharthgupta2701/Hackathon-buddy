const { z } = require("zod");
const { ChatGoogleGenerativeAI } = require("@langchain/google-genai");
const { ChatPromptTemplate } = require("@langchain/core/prompts");
const { StructuredOutputParser } = require("@langchain/core/output_parsers");

const model = new ChatGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_API_KEY,
    model: "gemini-2.5-flash",
    temperature: 0.6,
});

// Enhanced schema with alternatives for fine-tuning
const techDetailSchema = z.object({
    tech: z.string(),
    reasoning: z.string(),
    alternatives: z.array(z.object({
        tech: z.string(),
        reasoning: z.string(),
        difficulty: z.enum(['easier', 'similar', 'harder']).describe("Difficulty compared to main choice")
    })).length(2).describe("Two contextual alternatives based on team skills and project needs")
});

const stackOptionSchema = z.object({
    name: z.string().describe("A catchy name for the stack profile"),
    isRecommended: z.boolean().describe("Set to true for only one option"),
    frontend: techDetailSchema,
    backend: techDetailSchema,
    database: techDetailSchema,
    deployment: techDetailSchema,
    additionalTools: z.array(z.object({
        tech: z.string(),
        reasoning: z.string(),
        optional: z.boolean()
    })).describe("Suggested additional tools (auth, state management, etc.)"),
    styling: z.object({
        tech: z.string(),
        reasoning: z.string(),
        alternatives: z.array(z.string()).describe("Alternative styling solutions")
    })
});

const parser = StructuredOutputParser.fromZodSchema(
  z.object({
      stacks: z.array(stackOptionSchema).length(3).describe("Three distinct technology stack options")
  })
);

const formatInstructions = parser.getFormatInstructions();

const prompt = ChatPromptTemplate.fromTemplate(`
You are an expert solution architect AI for hackathons. Your role is to propose three distinct technology stacks AND provide intelligent alternatives for fine-tuning.

**Project Context:**
- Project Idea: {ideaTitle}
- Description: {ideaDescription}
- Team's Combined Skills: {skills}
- Problem Statement: {problemStatement}
- Proposed Solution: {solution}

**Your Task:**
Generate THREE (3) unique technology stack options. For EACH technology choice (Frontend, Backend, Database, Deployment), provide:
1. The main recommendation with reasoning
2. TWO contextual alternatives that make sense for this specific project and team

**Important Guidelines for Alternatives:**
- Base alternatives on the team's actual skills (e.g., if team knows Python, suggest Python frameworks)
- Consider project complexity (don't suggest overly complex alternatives for simple projects)
- Mark difficulty level: 'easier', 'similar', or 'harder' compared to main choice
- Provide specific reasoning for each alternative related to THIS project
- For additionalTools, suggest 2-4 tools that would genuinely help (auth, real-time, state management, etc.)
- For styling, suggest the main choice and 2-3 alternatives

**Stack Distribution:**
- Option 1: **Recommended** - Best balance for team skills and hackathon speed (isRecommended: true)
- Option 2: Alternative approach (e.g., different paradigm or technology focus)
- Option 3: Another viable alternative (e.g., cutting-edge or traditional approach)

Ensure alternatives are SPECIFIC to this project, not generic lists.

{formatInstructions}
`);

const techChain = prompt.pipe(model).pipe(parser);

const generateTechOptions = async (userInput, selectedIdea) => {
    const skills = userInput.team.map(member => member.skills).join(', ');

    const response = await techChain.invoke({
        problemStatement: userInput.problemStatement,
        solution: userInput.solution,
        skills: skills,
        ideaTitle: selectedIdea.title,
        ideaDescription: selectedIdea.description,
        formatInstructions: formatInstructions,
    });
    return response;
};

module.exports = { generateTechOptions };