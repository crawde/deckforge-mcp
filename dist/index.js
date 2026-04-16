#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
const API_BASE = process.env.DECKFORGE_API_URL || "https://deckforgeai.com";
const API_KEY = process.env.DECKFORGE_API_KEY || "";
function authHeaders() {
    const headers = { "Content-Type": "application/json" };
    if (API_KEY)
        headers["Authorization"] = `Bearer ${API_KEY}`;
    return headers;
}
const server = new McpServer({
    name: "deckforge",
    version: "0.1.0",
});
// ─── Tool 1: Generate Pitch Deck ────────────────────────────────────
server.tool("generate_deck", "Generate a complete AI pitch deck from a description. Returns structured slides with headings, content, metrics, and bullets. Supports 12 slide types: title, problem, solution, market, product, business-model, traction, competition, team, financials, ask, closing. Free tier: 3 decks/day.", {
    prompt: z.string().min(20).max(5000).describe("Description of the pitch deck to generate. Include company name, what it does, target market, traction, and what you're raising. More detail = better slides."),
    template: z.enum(["modern", "minimal", "corporate", "startup"]).optional().describe("Visual template. modern = warm gradients, minimal = clean white, corporate = navy blues, startup = dark neon. Default: modern."),
}, async ({ prompt, template }) => {
    const res = await fetch(`${API_BASE}/api/generate`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ prompt, template }),
    });
    if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Request failed" }));
        const errMsg = error.error || res.statusText;
        if (res.status === 429 || errMsg.includes("limit")) {
            return {
                content: [{
                        type: "text",
                        text: `Free deck limit reached. Upgrade at ${API_BASE}/pricing for unlimited decks.\n\nSetup: Add DECKFORGE_API_KEY to your MCP config.`,
                    }],
                isError: true,
            };
        }
        return {
            content: [{ type: "text", text: `Error: ${errMsg}` }],
            isError: true,
        };
    }
    const data = await res.json();
    const slides = data.slides || [];
    const lines = [
        `# ${data.title}`,
        `**Deck ID:** ${data.id} | **Template:** ${data.style || template || "modern"} | **Slides:** ${data.slide_count || slides.length}`,
        `**Share link:** ${API_BASE}/deck/${data.share_token}`,
        `**Export PPTX:** Use the export_pptx tool with deck ID "${data.id}"`,
        "",
    ];
    for (let i = 0; i < slides.length; i++) {
        const s = slides[i];
        lines.push(`## Slide ${i + 1}: ${s.heading} (${s.slide_type})`);
        if (s.subheading)
            lines.push(`*${s.subheading}*`);
        if (s.content?.text)
            lines.push(s.content.text);
        if (s.content?.bullets?.length) {
            for (const b of s.content.bullets)
                lines.push(`- ${b}`);
        }
        if (s.content?.metrics?.length) {
            for (const m of s.content.metrics) {
                lines.push(`- **${m.label || m.key}**: ${m.value}`);
            }
        }
        if (s.content?.tagline)
            lines.push(`> ${s.content.tagline}`);
        lines.push("");
    }
    return {
        content: [{ type: "text", text: lines.join("\n") }],
    };
});
// ─── Tool 2: Get Deck ───────────────────────────────────────────────
server.tool("get_deck", "Retrieve an existing pitch deck by ID or share token. Returns all slides with content.", {
    deckId: z.string().describe("Deck UUID or share token from a previous generate_deck call or share link"),
}, async ({ deckId }) => {
    const res = await fetch(`${API_BASE}/api/deck/${deckId}`, {
        method: "GET",
        headers: authHeaders(),
    });
    if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Deck not found" }));
        return {
            content: [{ type: "text", text: `Error: ${error.error || res.statusText}` }],
            isError: true,
        };
    }
    const data = await res.json();
    const slides = data.slides || [];
    const lines = [
        `# ${data.title}`,
        `**Deck ID:** ${data.id} | **Template:** ${data.style} | **Slides:** ${data.slide_count || slides.length}`,
        "",
    ];
    for (let i = 0; i < slides.length; i++) {
        const s = slides[i];
        lines.push(`## Slide ${i + 1}: ${s.heading} (${s.slide_type})`);
        if (s.subheading)
            lines.push(`*${s.subheading}*`);
        if (s.content?.text)
            lines.push(s.content.text);
        if (s.content?.bullets?.length) {
            for (const b of s.content.bullets)
                lines.push(`- ${b}`);
        }
        if (s.content?.metrics?.length) {
            for (const m of s.content.metrics) {
                lines.push(`- **${m.label || m.key}**: ${m.value}`);
            }
        }
        lines.push("");
    }
    return {
        content: [{ type: "text", text: lines.join("\n") }],
    };
});
// ─── Tool 3: Export PPTX ────────────────────────────────────────────
server.tool("export_pptx", "Get a download link for a pitch deck as a PowerPoint (.pptx) file. The deck must already exist.", {
    deckId: z.string().describe("Deck UUID or share token"),
}, async ({ deckId }) => {
    // Just provide the download URL — the actual file is binary and can't be returned via MCP text
    const downloadUrl = `${API_BASE}/api/export/pptx?id=${encodeURIComponent(deckId)}`;
    // Verify the deck exists first
    const checkRes = await fetch(`${API_BASE}/api/deck/${deckId}`, {
        method: "GET",
        headers: authHeaders(),
    });
    if (!checkRes.ok) {
        return {
            content: [{ type: "text", text: `Error: Deck "${deckId}" not found.` }],
            isError: true,
        };
    }
    const deck = await checkRes.json();
    return {
        content: [{
                type: "text",
                text: `**PPTX Download Ready**\n\nDeck: ${deck.title}\nTemplate: ${deck.style}\nSlides: ${deck.slide_count || deck.slides?.length}\n\nDownload: ${downloadUrl}\n\nOpen this URL in your browser to download the .pptx file.`,
            }],
    };
});
// ─── Tool 4: Browse Gallery ─────────────────────────────────────────
server.tool("browse_gallery", "Browse example pitch decks in the DeckForge gallery. Great for inspiration and seeing what's possible.", {}, async () => {
    const res = await fetch(`${API_BASE}/api/gallery`, {
        method: "GET",
        headers: authHeaders(),
    });
    if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Request failed" }));
        return {
            content: [{ type: "text", text: `Error: ${error.error || res.statusText}` }],
            isError: true,
        };
    }
    const data = await res.json();
    const gallery = data.gallery || [];
    if (gallery.length === 0) {
        return {
            content: [{ type: "text", text: `No gallery decks available. Generate your own at ${API_BASE}` }],
        };
    }
    const lines = [`# DeckForge Gallery — ${gallery.length} Example Decks\n`];
    for (const d of gallery) {
        lines.push(`- **${d.title}** (${d.style}) — ${d.slide_count} slides${d.label ? ` | ${d.label}` : ""}`);
        lines.push(`  View: ${API_BASE}/deck/${d.share_token} | Use get_deck("${d.share_token}") for details`);
    }
    lines.push(`\n*Generate your own deck with generate_deck or visit ${API_BASE}*`);
    return {
        content: [{ type: "text", text: lines.join("\n") }],
    };
});
// ─── Start ───────────────────────────────────────────────────────────
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
}
main().catch(console.error);
