# API — Architecture

The HTTP server: it stores the user's data in PostgreSQL and serves it to the web app. It leaves ranking to the engine, which it calls as a library, and display to the web app.

What several parts share is in `documentation/ARCHITECTURE.md`. Why something was chosen is in this part's `decisions/` folder, except for older reasons, which are still in the architecture text until they're moved (§ 99).

## Structure

Not written yet (§ 86).

## Connections to other parts

Not written yet (§ 86).

## How it works

Until § 86 moves the text here, it's in `documentation/ARCHITECTURE.md` § API Layer and § Database. Make changes there.
