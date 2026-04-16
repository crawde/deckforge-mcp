# DeckForge MCP Server

AI-powered pitch deck generation with PPTX export — accessible from any MCP-compatible AI assistant.

## What It Does

DeckForge generates complete, professional pitch decks from a text description. Describe your company, and get a full investor deck with 12 structured slide types. Export to PowerPoint with one click.

### Tools

| Tool | Description |
|------|-------------|
| `generate_deck` | Generate a complete pitch deck from a description — returns structured slides with content, metrics, and layout |
| `get_deck` | Retrieve an existing deck by ID or share token |
| `export_pptx` | Get a PPTX download link for any deck |
| `browse_gallery` | Browse example pitch decks for inspiration |

## Installation

```bash
npx deckforge-mcp
```

### Claude Desktop

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "deckforge": {
      "command": "npx",
      "args": ["-y", "deckforge-mcp"],
      "env": {
        "DECKFORGE_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

### Cursor / VS Code

```json
{
  "deckforge": {
    "command": "npx",
    "args": ["-y", "deckforge-mcp"],
    "env": {
      "DECKFORGE_API_KEY": "your-api-key-here"
    }
  }
}
```

## API Key

- **Without API key**: 3 free decks/day (IP-limited)
- **With API key**: Unlimited deck generation, saved decks, analytics

Get your API key at [deckforgeai.com/pricing](https://deckforgeai.com/pricing).

## Templates

- **modern** — Warm gradient oranges and reds
- **minimal** — Clean white with blue accents
- **corporate** — Navy blues, boardroom-ready
- **startup** — Dark background with neon accents

## Example Usage

> "Create a pitch deck for a B2B SaaS that does AI-powered contract analysis. We're raising $2M seed, have 50 customers and $400K ARR."

> "Generate a corporate-style investor deck for a healthcare startup targeting hospital procurement"

> "Show me the gallery decks for inspiration"

## License

MIT
