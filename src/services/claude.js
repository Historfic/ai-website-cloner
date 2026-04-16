import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.CLAUDE_API_KEY });

export async function generateHTML(imageBuffer, mimeType, prompt) {
  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: { type: "base64", media_type: mimeType, data: imageBuffer.toString("base64") },
          },
          {
            type: "text",
            text: `You are an expert frontend developer and UI designer. Your job is to synthesize a NEW website inspired by the uploaded design — not copy it.

Step 1 — Extract the design language:
- Layout structure and grid/flex patterns
- Color palette (extract exact hex values where possible)
- Typography scale (sizes, weights, hierarchy)
- Spacing rhythm and sizing system
- UI component style (buttons, cards, nav, forms)
- Visual tone (minimal, bold, corporate, playful, etc.)

Step 2 — Synthesize a new website:
- Use Tailwind CSS via CDN: <script src="https://cdn.tailwindcss.com"></script>
- Apply the extracted design language to create something new
- Let the user's instructions guide the purpose, content, and creative direction
- Use semantic HTML elements with realistic, context-appropriate content
- Inline SVGs for any icons needed

User instructions: ${prompt || "Synthesize a modern, well-structured website using this design language."}

Return ONLY raw HTML. No markdown. No explanation. No code fences. Start with <!DOCTYPE html>.`,
          },
        ],
      },
    ],
  });

  return message.content[0].text;
}

export async function refineHTML(currentHTML, feedback) {
  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `You are an expert frontend developer refining an existing generated website.

Current HTML:
${currentHTML}

User feedback: ${feedback}

Rules:
- Only change what the feedback explicitly asks for
- Keep all other sections, styles, and content exactly the same
- Preserve all Tailwind classes not related to the change
- Return the complete updated HTML file

Return ONLY raw HTML. No markdown. No explanation. No code fences. Start with <!DOCTYPE html>.`,
          },
        ],
      },
    ],
  });

  return message.content[0].text;
}

export async function compareImageWithHTML(imageBuffer, mimeType, generatedHTML) {
  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "This is the ORIGINAL design screenshot that was used as reference.",
          },
          {
            type: "image",
            source: { type: "base64", media_type: mimeType, data: imageBuffer.toString("base64") },
          },
          {
            type: "text",
            text: `This is the GENERATED HTML synthesized from it:

${generatedHTML}

Compare the original design language with the generated HTML implementation. Identify gaps between what was intended and what was produced.

Return a JSON object with this exact shape:
{
  "layout": ["specific actionable issue"],
  "spacing": ["specific actionable issue"],
  "missing": ["specific missing element or component"],
  "colors": ["specific color mismatch with values if possible"]
}

Be specific (e.g. "Nav links are left-aligned, original centers them" not "nav is wrong").
Use an empty array for categories with no issues.
Return ONLY the JSON. No markdown. No explanation.`,
          },
        ],
      },
    ],
  });

  return JSON.parse(message.content[0].text);
}
