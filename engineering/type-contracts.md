# TypeScript contract ownership

The root `types/` directory is the single location for hand-authored TypeScript interfaces, type aliases, anonymous object contracts extracted from application code, component props/events, and database/repository shapes. Generated Nuxt, Vue and Prisma types remain generated and must not be copied.

| Domain | Contract module |
| --- | --- |
| Navigation, route keys | `types/navigation.ts` (derived from navigation data) |
| Public search, detail, pagination, curriculum | `types/discovery.ts` |
| Practice requests, questions, feedback | `types/practice.ts` |
| Account and registration responses | `types/account.ts` |
| Markdown tokens | `types/markdown.ts` |
| UI props, events, handles and variants | `types/ui.ts` |
| Private content/answer keys, database rows, repository and user synchronization | `types/server/` |

Import directly by domain with `import type`; do not add runtime exports, a universal barrel, global ambient aliases, mirrored interfaces, or private server-only contracts to Vue client components. Types may describe successful API responses but never replace validation or authorization of untrusted input. The navigation contracts derive from the actual immutable runtime navigation table, not copied string unions.

Ordinary inference, primitive annotations, third-party library types and standard TypeScript generic utilities belong naturally in implementation code. Do not manufacture a type alias for every inferred local expression or import external declarations into this registry merely to re-export them.

`npm test` runs the TypeScript AST hygiene checks as well as the existing application tests. Explicit `any` and unchecked non-null assertions are rejected; validate external data and narrow values rather than asserting a missing value exists. A new type or inline structural type in an app/server/shared implementation must be placed in the relevant registry module before review. Server-only contracts may be imported by server/pure policy implementations, not by app components.
