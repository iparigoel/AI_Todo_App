import { db } from './db/index.js';
import { todosTable } from './db/schema.js';
import { ilike, eq } from 'drizzle-orm';
import readlineSync from 'readline-sync';
import fetch from 'node-fetch';

/* =======================
   HUGGING FACE CONFIG
======================= */
const HF_API_KEY = process.env.HF_API_KEY;
const HF_MODEL = "openai/gpt-oss-120b";

/* =======================
   DB TOOLS
======================= */
async function getAllTodos() {
    return await db.select().from(todosTable);
}

async function createTodo(todo) {
    const [result] = await db
        .insert(todosTable)
        .values({ todo })
        .returning({ id: todosTable.id });

    return result.id;
}

async function deleteTodoById(id) {
    await db.delete(todosTable).where(eq(todosTable.id, id));
    return "Deleted";
}

async function searchTodo(search) {
    return await db
        .select()
        .from(todosTable)
        .where(ilike(todosTable.todo, `%${search}%`));
}

const tools = {
    getAllTodos,
    createTodo,
    deleteTodoById,
    searchTodo,
};

/* =======================
   SYSTEM PROMPT
======================= */
const SYSTEM_PROMPT = `
You are an AI To-Do List Assistant.

IMPORTANT RULES (FOLLOW STRICTLY):
1. You must return EXACTLY ONE valid JSON object per response.
2. Do NOT return multiple JSON objects.
3. Do NOT add explanations, comments, or extra text.
4. Your response MUST start with { and end with }.
5. Never include PLAN, ACTION, OBSERVATION, and OUTPUT together.
6. Wait for the next user or observation message after each step.

JSON RESPONSE FORMAT (ONLY ONE PER RESPONSE):

PLAN:
{ "type": "plan", "plan": "short reasoning" }

ACTION:
{ "type": "action", "function": "tool_name", "input": "value" }

OUTPUT:
{ "type": "output", "output": "message to user" }

AVAILABLE TOOLS:
- getAllTodos()
- createTodo(todo: string)
- deleteTodoById(id: number)
- searchTodo(query: string)

USAGE RULES:
- First respond with a PLAN.
- After PLAN, respond with an ACTION if a tool is needed.
- After receiving an OBSERVATION, respond with OUTPUT.
- If no tool is required, respond directly with OUTPUT.
`;

/* =======================
   HF CALL FUNCTION
======================= */
async function callHF(messages) {

    const response = await fetch(
        "https://router.huggingface.co/v1/chat/completions",
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${HF_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: HF_MODEL,
                messages: messages,
                temperature: 0.2,
                max_tokens: 500,
            }),
        }
    );
    if (!response.ok) {
        const text = await response.text();
        throw new Error(text);
    }

    const data = await response.json();

    return data.choices[0].message.content.trim();
}

/* =======================
   CHAT LOOP
======================= */
const messages = [{ role: "system", content: SYSTEM_PROMPT }];

console.log("🤖 AI Todo Assistant (Hugging Face)");
console.log("Type 'exit' to quit\n");

while (true) {
    const query = readlineSync.question(">> ");
    if (query.toLowerCase() === "exit") break;

    messages.push({
        role: "user",
        content: query,
    });

    while (true) {
        let result;

        try {
            result = await callHF(messages);
        } catch (err) {
            console.log("🤖 HF Error:", err.message);
            break;
        }

        messages.push({ role: "assistant", content: result });

        console.log(`\n\n---------Start AT ---------`);
        console.log(result);
        console.log(`---------End AT ---------\n\n`);

        let action;
        try {
            action = JSON.parse(result);
        } catch {
            console.log("🤖 Invalid JSON from model:", result);
            break;
        }

        if (action.type === "output") {
            console.log(`🤖: ${action.output}`);
            break;
        }

        if (action.type === "action") {
            const fn = tools[action.function];
            if (!fn) throw new Error("Invalid tool");

            const observation =
                action.function === "deleteTodoById"
                    ? await fn(Number(action.input))
                    : await fn(action.input);

            messages.push({
                role: "assistant",
                content: JSON.stringify({
                    type: "observation",
                    observation,
                }),
            });

        }
    }
}
