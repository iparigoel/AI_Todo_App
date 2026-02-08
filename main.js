import { db } from './db/index.js';
import { todosTable } from './db/schema.js';
import { ilike, eq } from 'drizzle-orm';
import { GoogleGenerativeAI } from "@google/generative-ai";
import readlineSync from 'readline-sync';

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Tools (Keep your existing tool logic)
async function getAllTodos() {
    const todos = await db.select().from(todosTable);
    return todos;
}

async function createTodo(todo) {
    const [result] = await db.insert(todosTable).values({ todo }).returning({ id: todosTable.id });
    return result.id;
}

async function deleteTodoById(id) {
    await db.delete(todosTable).where(eq(todosTable.id, id));
    return "Success";
}

async function searchTodo(search) {
    const todos = await db.select().from(todosTable).where(ilike(todosTable.todo, `%${search}%`));
    return todos;
}

const tools = { getAllTodos, createTodo, deleteTodoById, searchTodo };

const SYSTEM_PROMPT = `
You are an AI To-Do List Assistant with START, PLAN, ACTION, Observation and Output State.
Wait for the user prompt and first PLAN using available tools.
After Planning, Take the action with appropriate tools and wait for Observation based on Action.
Once you get the observations, Return the AI response based on START prompt and observations.

Available Tools:
- getAllTodos(): Returns all items
- createTodo(todo: String): Returns created ID
- deleteTodoById(id: string): Deletes by ID
- searchTodo(query: string): Search items

You must strictly follow the JSON output format.
Example: { "type": "plan", "plan": "I will search for the task" }
Example: { "type": "action", "function": "getAllTodos", "input": "" }
Example: { "type": "output", "output": "Task added!" }
`;

// Initialize the model with System Instructions
const model = genAI.getGenerativeModel({
    model: "gemini-1.5-flash-latest", // or gemini-1.5-pro
    systemInstruction: SYSTEM_PROMPT,
    generationConfig: {
        responseMimeType: "application/json",
    },
});

const chat = model.startChat({
    history: [],
});

while (true) {
    const query = readlineSync.question('>> ');
    let userMessage = JSON.stringify({ type: 'user', user: query });

    while (true) {
        const result = await chat.sendMessage(userMessage);
        const responseText = result.response.text();
        
        let action;
        try {
            action = JSON.parse(responseText);
        } catch (e) {
            console.log("🤖 Error parsing JSON:", responseText);
            break;
        }

        if (action.type === 'output') {
            console.log(`🤖: ${action.output}`);
            break; 
        } else if (action.type === 'action' || action.type === 'plan') {
            
            if (action.type === 'action') {
                const fn = tools[action.function];
                if (!fn) {
                    userMessage = JSON.stringify({ type: 'observation', observation: "Error: Tool not found" });
                    continue;
                }

                console.log(`🔧 Running: ${action.function}...`);
                const observation = action.function === "deleteTodoById" 
                    ? await fn(Number(action.input)) 
                    : await fn(action.input);

                // Send the observation back to Gemini to continue the loop
                userMessage = JSON.stringify({ type: 'observation', observation });
            } else {
                // If it's just a 'plan', we need to tell the model to proceed to action
                userMessage = "Proceed with the action based on your plan.";
            }
        }
    }
}