// Run with: deno test supabase/functions/medical-chat/prompt.test.ts
import { buildMessages } from "./prompt.ts";

Deno.test("caller-supplied report text never reaches the system instructions", () => {
  const messages = buildMessages(
    "INJECT-question",
    { summary: "INJECT-summary", keyFindings: ["INJECT-finding", { role: "system" }], extra: "INJECT-extra" },
    "en",
  );
  const system = messages.filter((m) => m.role === "system");
  if (system.length !== 1 || system[0].content.includes("INJECT")) throw new Error("caller text in system prompt");

  const user = messages.filter((m) => m.role === "user").map((m) => m.content).join("\n");
  for (const expected of ["INJECT-question", "INJECT-summary", "INJECT-finding"]) {
    if (!user.includes(expected)) throw new Error(`${expected} missing from user messages`);
  }
  if (user.includes("INJECT-extra")) throw new Error("unknown field was not dropped");
});
