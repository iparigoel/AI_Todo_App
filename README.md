# 🤖 AI Todo App

An intelligent command-line To-Do application powered by Large Language Models that can understand natural language and perform actions like creating, searching, and deleting tasks using tool-calling workflows.

---

## 🚀 Features

* 🤖 AI-powered task management using LLMs
* 🧠 Natural language understanding
* 🔧 Tool-calling architecture (PLAN → ACTION → OBSERVATION → OUTPUT)
* 📋 Create, delete, search, and list todos
* 🔁 Multi-step reasoning with structured JSON responses
* ⚡ CLI-based interactive chat interface
* 🔌 Supports multiple LLM providers:

  * Hugging Face (GPT-OSS model)
  * Google Gemini

---

## 🛠️ Tech Stack

* Node.js (ES Modules)
* PostgreSQL
* Drizzle ORM
* Hugging Face Inference API
* Google Generative AI (Gemini)
* node-fetch
* readline-sync

---

## 📂 Project Structure

```bash id="d7s2k1"
AI_Todo_App/
│
├── db/
│   ├── index.js          # Database connection
│   └── schema.js         # Drizzle schema
│
├── home.js               # Hugging Face LLM implementation
├── main.js               # Gemini LLM implementation
├── package.json
└── README.md
```

---

## ⚙️ Installation & Setup

### 1. Clone the repository

```bash id="l1k8pz"
git clone https://github.com/iparigoel/AI_Todo_App.git
cd AI_Todo_App
```

### 2. Install dependencies

```bash id="n4v2xr"
pnpm install
```

### 3. Environment Variables

Create a `.env` file:

```env id="g7m5yt"
DATABASE_URL=your_postgres_connection_string
HF_API_KEY=your_huggingface_api_key
GEMINI_API_KEY=your_gemini_api_key
```

---

## ▶️ Running the Application

### Using Hugging Face

```bash id="q2k9sl"
node home.js
```

### Using Gemini

```bash id="x8w3mc"
node main.js
```

---

## 💡 How It Works

* User enters a natural language query
* The AI generates a structured JSON response:

  * **PLAN** → reasoning step
  * **ACTION** → calls a tool (DB operation)
  * **OBSERVATION** → result of tool
  * **OUTPUT** → final response to user
* Tools interact with the database via Drizzle ORM
* The loop continues until a final output is produced

---

## 🔧 Available Tools

* `getAllTodos()` → Fetch all tasks
* `createTodo(todo)` → Add a new task
* `deleteTodoById(id)` → Delete a task
* `searchTodo(query)` → Search tasks

---

## 📌 Example Commands

```bash id="z5k3jd"
>> add a task to study DSA
>> show all my tasks
>> delete task with id 2
>> find tasks related to coding
```

---

## 📌 Future Improvements

* Web-based UI (React/Next.js)
* Voice-based commands
* Task prioritization
* Deadline & reminder system
* Multi-user support

---

## 🤝 Contributing

Contributions are welcome!

---

## 📄 License

MIT License
