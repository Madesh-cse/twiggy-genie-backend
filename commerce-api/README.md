# Twiggy Genie Commerce API

Express + TypeScript REST service. Owns authentication, restaurant/dish discovery, cart and order business logic, safety validation, and order simulation.

## Local setup

1. Install dependencies in this directory.
2. Copy `.env.example` to `.env`.
3. Configure MongoDB and JWT values.
4. Run the development script defined in `package.json`.

## Required evaluator endpoint

Implement `POST /api/eval/token` to create a fresh user from the supplied profile and return `{ "token": "..." }`.

## Deployment

Deploy this directory as an independent Render web service. Configure environment variables in Render. The MCP server must use the deployed service URL.
