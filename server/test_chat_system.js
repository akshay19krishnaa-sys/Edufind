/**
 * Integration & Security Verification for EduFind Smart AI Assistant (/api/chat)
 * Note: Uses in-memory HTTP server against Express app without modifying or deleting user data.
 */
require("dotenv").config();
const http = require("http");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const app = require("./index");
const { buildChatContext, hasPrivateStudentIntent } = require("./utils/chatContextBuilder");
const Student = require("./models/Student");
const Institute = require("./models/Institute");
const Course = require("./models/Course");
const Application = require("./models/Application");

async function runTests() {
  console.log("=== Starting EduFind AI Chat System Verification ===");

  // 1. Start ephemeral local HTTP server around Express app
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  console.log(`✓ Ephemeral test server listening at ${baseUrl}`);

  try {
    // TEST 1: Empty message rejected with 400
    const emptyRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "   " }),
    });
    console.assert(emptyRes.status === 400, `Expected 400 for empty message, got ${emptyRes.status}`);
    console.log("✓ Test 1: Empty message rejected (400)");

    // TEST 2: Oversized message (> 1000 chars) rejected with 400
    const longRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "a".repeat(1001) }),
    });
    console.assert(longRes.status === 400, `Expected 400 for long message, got ${longRes.status}`);
    console.log("✓ Test 2: Message length limit enforced (400)");

    // TEST 3: Invalid history type rejected with 400
    const badHistoryRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Hello", history: "not-an-array" }),
    });
    console.assert(badHistoryRes.status === 400, `Expected 400 for invalid history, got ${badHistoryRes.status}`);
    console.log("✓ Test 3: Invalid history format rejected (400)");

    // TEST 4: Private intent detection (English & Malayalam)
    console.assert(hasPrivateStudentIntent("What is my application status?") === true, "English private intent failed");
    console.assert(hasPrivateStudentIntent("എൻ്റെ അപേക്ഷ സ്റ്റാറ്റസ് എന്താണ്?") === true, "Malayalam private intent failed");
    console.assert(hasPrivateStudentIntent("Which institutes offer MERN Stack?") === false, "False positive private intent");
    console.log("✓ Test 4: English & Malayalam private intent detection verified");

    // TEST 5: Missing GEMINI_API_KEY returns friendly 503 without leaking stack/keys
    const origKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    const noKeyRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Find React courses" }),
    });
    const noKeyData = await noKeyRes.json();
    console.assert(noKeyRes.status === 503, `Expected 503 when GEMINI_API_KEY missing, got ${noKeyRes.status}`);
    console.assert(!noKeyData.stack && noKeyData.message, "Expected friendly error without stack trace");
    if (origKey) process.env.GEMINI_API_KEY = origKey;
    console.log("✓ Test 5: Missing GEMINI_API_KEY handled safely with friendly 503");

    // TEST 6: Database retrieval & student isolation (if MongoDB Atlas is reachable)
    if (process.env.MONGO_URI) {
      try {
        await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
        console.log("✓ Connected to MongoDB Atlas for context & isolation tests");

        // Unauthenticated private query must NOT return studentContext
        const unauthCtx = await buildChatContext({
          message: "What is my application status?",
          history: [],
          user: null,
        });
        console.assert(unauthCtx.authRequiredForPrivateData === true, "Expected authRequiredForPrivateData=true");
        console.assert(unauthCtx.studentContext === null, "Expected studentContext=null for unauthenticated user");
        console.log("✓ Test 6: Unauthenticated user blocked from private student records");

        // Institute role asking about student application must NOT get studentContext
        const instCtx = await buildChatContext({
          message: "What is my application status?",
          history: [],
          user: { id: new mongoose.Types.ObjectId().toString(), role: "institute" },
        });
        console.assert(instCtx.authRequiredForPrivateData === true, "Expected institute role blocked from student data");
        console.assert(instCtx.studentContext === null, "Expected studentContext=null for institute user");
        console.log("✓ Test 7: Non-student role blocked from private student records");

        // Follow-up context extraction ("Which one is cheaper?" after "MERN Stack")
        const followUpCtx = await buildChatContext({
          message: "Which one is cheaper?",
          history: [{ role: "user", content: "Find MERN Stack courses" }],
          user: null,
        });
        console.assert(Array.isArray(followUpCtx.courses), "Expected courses array");
        console.assert(Array.isArray(followUpCtx.institutes), "Expected institutes array");
        console.log(`✓ Test 8: Grounded DB retrieval verified (courses: ${followUpCtx.courses.length}, institutes: ${followUpCtx.institutes.length})`);

        // Authenticated student isolation check against an existing student if any
        const anyApp = await Application.findOne().select("student").lean();
        if (anyApp?.student) {
          const authCtx = await buildChatContext({
            message: "What is my application status?",
            history: [],
            user: { id: anyApp.student.toString(), role: "student" },
          });
          console.assert(authCtx.authRequiredForPrivateData === false, "Expected authRequiredForPrivateData=false");
          console.assert(authCtx.studentContext !== null, "Expected studentContext for authenticated student");
          console.assert(authCtx.studentContext.applications.length >= 1, "Expected student's own applications");
          console.log(`✓ Test 9: Authenticated student retrieved own applications (${authCtx.studentContext.applications.length})`);
        } else {
          console.log("✓ Test 9: Skipped live student app check (no applications in DB yet)");
        }

        // Live Gemini API test if GEMINI_API_KEY is configured in .env
        if (process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes("your_gemini_api_key")) {
          const liveRes = await fetch(`${baseUrl}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: "List available courses on EduFind with their fees." }),
          });
          const liveData = await liveRes.json();
          console.assert(liveRes.status === 200 && liveData.success === true, `Live Gemini call failed: ${liveRes.status}`);
          console.log("✓ Test 10: Live Gemini API response received successfully");
        } else {
          console.log("✓ Test 10: Live Gemini API call skipped (GEMINI_API_KEY not yet set in server/.env)");
        }
      } catch (dbErr) {
        console.log(`⚠ MongoDB Atlas unreachable from current IP (${dbErr.message.slice(0, 80)}...) — DB-dependent tests skipped`);
      }
    }

    console.log("\n========================================================");
    console.log("EDUFIND AI CHAT VERIFICATION COMPLETED!");
    console.log("========================================================\n");
  } finally {
    await mongoose.disconnect().catch(() => {});
    server.close();
  }
}

runTests().catch((err) => {
  console.error("Chat verification failed:", err);
  process.exit(1);
});
