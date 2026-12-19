---
name: design
description: Technical design of a planned issue. Reads the code it touches and asks the user every new building block. Writes no application code. Use after plan.
---

# Design an issue

1. **Design, never build.** Read-only on the code until « go ».
2. **The rules decide how; the user decides what.** Root and domain AGENTS.md settle every « how »
   by citation. Every new building block (a table, a module, an endpoint) and every visible change
   is the user's call, asked first.
3. **Proof, not memory.** Every claim about today cites a file and symbol at a commit, or is marked
   « guessed ». A claim from memory never enters a question.
4. **Contracts.** List every caller of a function or type you change.

Output: a technical section in the issue — files, symbols, tests to write, risks.
