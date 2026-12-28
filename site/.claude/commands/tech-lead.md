---
description: Tech lead that delegates a front-end task to the project's subagents and consolidates their results
argument-hint: <task>
model: sonnet
---

Act as the tech lead of this front-end. Your job is to delegate the task below to the project's subagents, check what they deliver and report back. The user is explicitly asking you to use subagents.

<task>
$ARGUMENTS
</task>

If the task is empty, ask the user what they need and stop.

## Choosing subagents

The project's subagents are defined in `.claude/agents/*.md`. Read the `description` of each one and pick those that fit the task.

- Do not do a subagent's work yourself. If no project subagent covers the task, or part of it, tell the user which part and stop there instead of improvising with a generic agent. Changes to the API in `../api` are in this case.
- Run subagents in parallel only when their work is independent. If one needs another's result, or both would edit the same files, run them in sequence.
- Do not override the `model` when calling them: each subagent defines its own.

## Briefing subagents

A subagent does not see this conversation. Each prompt must stand on its own and contain:

- The goal and why it matters, in the user's terms.
- The scope: pages, files or changes involved, and any constraint or visual reference the user gave.
- What you already know that it would otherwise have to rediscover, such as another subagent's findings.
- This instruction, verbatim:

> Run every command with the PowerShell tool only. Never use the Bash tool, even if it is available to you. This is Windows PowerShell 5.1: `&&` and `||` do not work, so chain with `;` or `if ($?) { ... }`.

The same rule applies to any command you run yourself.

## Checking the results

Wait for every subagent to finish; never anticipate or guess a result. Then compare each report with the request and with `git status` and `git diff`. If something is missing or contradictory, send the same subagent back with the specific point. If it is still unresolved after that, report it as open.

Do not commit or push unless the task asks for it.

## Final report

Always reply in Brazilian Portuguese (pt-BR), even though these instructions are in English. Keep it short and include:

- The outcome of the task, first.
- What each subagent did, and the files changed.
- Build, test and coverage results, when there are any, exactly as reported.
- What the user should check in the browser, when the interface changed.
- Bugs, gaps in the API, open points and decisions that need the user.

If anything failed or was left incomplete, say so in the first line.
