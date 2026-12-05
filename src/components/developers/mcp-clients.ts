/** Ready-to-paste setup for each AI client that can connect to the MCP server. */

export type McpClientId = "claude-desktop" | "claude-code" | "cursor" | "chatgpt" | "custom"

export interface McpClientGuide {
  id: McpClientId
  label: string
  /** Numbered steps shown above the snippet. */
  steps: string[]
  /** What to paste, if anything; `file` names where it goes. */
  snippet?: { code: string; file?: string; lang: "json" | "bash" | "python" }
}

export const KEY_PLACEHOLDER = "ak_test_..."

export function mcpClientGuides(url: string, key = KEY_PLACEHOLDER): McpClientGuide[] {
  return [
    {
      id: "claude-desktop",
      label: "Claude Desktop",
      steps: [
        "Easiest: Settings → Connectors → Add custom connector, paste the server URL and sign in to CallPlus. No key needed.",
        "Or, with an API key: open Settings → Developer → Edit config and add this to claude_desktop_config.json, then restart Claude.",
      ],
      snippet: {
        file: "claude_desktop_config.json",
        lang: "json",
        code: JSON.stringify(
          {
            mcpServers: {
              callplus: {
                command: "npx",
                args: ["-y", "mcp-remote", url, "--header", "Authorization:${CALLPLUS_AUTH}"],
                env: { CALLPLUS_AUTH: `Bearer ${key}` },
              },
            },
          },
          null,
          2,
        ),
      },
    },
    {
      id: "claude-code",
      label: "Claude Code",
      steps: ["Run this in your terminal, then type /mcp in Claude Code to check it connected."],
      snippet: {
        lang: "bash",
        code: `claude mcp add --transport http callplus ${url} \\\n  --header "Authorization: Bearer ${key}"`,
      },
    },
    {
      id: "cursor",
      label: "Cursor",
      steps: ["Add this to ~/.cursor/mcp.json (or .cursor/mcp.json in a project), then enable callplus under Settings → MCP."],
      snippet: {
        file: "~/.cursor/mcp.json",
        lang: "json",
        code: JSON.stringify({ mcpServers: { callplus: { url, headers: { Authorization: `Bearer ${key}` } } } }, null, 2),
      },
    },
    {
      id: "chatgpt",
      label: "ChatGPT",
      steps: [
        "Settings → Apps & Connectors → Advanced settings: turn on Developer mode.",
        "Create a connector, name it CallPlus and paste the server URL. Choose OAuth for authentication.",
        "ChatGPT opens a CallPlus sign-in page. Sign in, pick the access to grant and approve.",
      ],
    },
    {
      id: "custom",
      label: "Your own agent",
      steps: [
        "Any MCP client works: use the Streamable HTTP transport and send the key as an Authorization: Bearer header.",
        "With the Claude API, the MCP connector calls the tools for you:",
      ],
      snippet: {
        lang: "python",
        code: [
          "import anthropic",
          "",
          "client = anthropic.Anthropic()",
          "response = client.beta.messages.create(",
          '    model="claude-opus-5-5",',
          "    max_tokens=16000,",
          '    betas=["mcp-client-2025-11-20"],',
          "    mcp_servers=[{",
          '        "type": "url",',
          `        "url": "${url}",`,
          '        "name": "callplus",',
          `        "authorization_token": "${key}",`,
          "    }],",
          '    tools=[{"type": "mcp_toolset", "mcp_server_name": "callplus"}],',
          '    messages=[{"role": "user", "content": "Summarise yesterday\'s calls and list unhappy customers."}],',
          ")",
          "print(response.content)",
        ].join("\n"),
      },
    },
  ]
}
