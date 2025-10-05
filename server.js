require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path'); // 👈 ADD THIS LINE
const { generateIdea } = require('./agents/ideaAgent');
const { generateTechOptions } = require('./agents/techAgent');
const { generateRoadmap } = require('./agents/roadmapAgent');

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

// 👇 ADD THIS MIDDLEWARE
// This will serve all files from the 'public' folder
app.use(express.static(path.join(__dirname, 'public')));

// --- Your API endpoints remain the same ---

// Endpoint for Idea Agent
app.post('/api/agents/idea', async (req, res) => {
    try {
        const { problemStatement, solution, team } = req.body;
        const ideas = await generateIdea(problemStatement, solution, team);
        res.json(ideas);
    } catch (error) {
        console.error('Error in /api/agents/idea:', error);
        res.status(500).json({ error: 'Failed to generate ideas.' });
    }
});

// Endpoint for Tech Agent
app.post('/api/agents/tech', async (req, res) => {
    try {
        const { userInput, selectedIdea } = req.body;
        const techOptions = await generateTechOptions(userInput, selectedIdea);
        res.json(techOptions);
    } catch (error) {
        console.error('Error in /api/agents/tech:', error);
        res.status(500).json({ error: 'Failed to generate tech options.' });
    }
});

// Endpoint for Roadmap Agent
app.post('/api/agents/roadmap', async (req, res) => {
    try {
        const { userInput, selectedIdea, chosenStack } = req.body;
        if (!userInput || !selectedIdea || !chosenStack) {
            return res.status(400).json({ error: 'Missing required fields for roadmap generation.' });
        }
        const roadmap = await generateRoadmap(userInput, selectedIdea, chosenStack);
        res.json(roadmap);
    } catch (error) {
        console.error('Error in /api/agents/roadmap:', error);
        res.status(500).json({ error: 'Failed to generate roadmap.' });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
});