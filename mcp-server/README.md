# Twiggy Genie MCP Server

Remote MCP server using the official MCP TypeScript SDK and Streamable HTTP transport.

## Local setup

1. Install dependencies in this directory.
2. Copy `.env.example` to `.env`.
3. Configure the Commerce API URL and token verification settings.
4. Run the development script defined in `package.json`.

## MCP endpoint

`/mcp`

Implement the eight required tools listed in the root README. Authenticate each user with a Bearer token and call the Commerce API for business operations.

## Deployment

Deploy this directory as an independent Render web service. Configure its deployed Commerce API URL and authentication settings. Verify the deployed `/mcp` endpoint with MCP Inspector or another compatible MCP client.
