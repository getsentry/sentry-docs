---
name: progressive-disclosure
description: Explain complex technical content in layers, so a reader can stop after any layer and still hold a correct model. Use when writing or restructuring an architecture page, a system overview, an internals page in develop-docs/, or any explanation that spans several services or repositories. Use when asked to "simplify this page", "make this high level", "explain end to end", "rehaul this doc", or when a page front-loads detail and loses the reader. Do NOT use for API reference, SDK setup guides, how-to guides, or changelogs.
---

# Progressive Disclosure for Technical Explanations

A reader arrives with one question and a limited budget. Give the whole system in one sentence, then in one picture, then stage by stage. Each layer MUST be true by itself. A later layer adds detail. It never corrects an earlier one.

## Step 1: Build the Model Before You Write

Read the source of every service the topic touches. Then answer these questions in notes, not in the doc:

1. What goes in, what comes out, and who decides what happens in between?
2. Which stages does the data cross, in the order the system runs them?
3. At each stage, which decision would surprise a new engineer, and why did the authors make it?
4. How does the system fail, and in which direction?
5. How can an operator see that it works?

If you can't write the one-sentence answer to question 1, you don't understand the system yet. Keep reading.

## Step 2: Lay Out the Layers

| Layer | Content | Reader can stop here and know |
| --- | --- | --- |
| 0 | One sentence | What the system does and why it exists |
| 1 | One diagram of the full path, with a short paragraph | Which parts exist and what flows between them |
| 2 | One section or page per stage, in data-flow order | How each stage decides, and why |
| 3 | Edge cases, failure behavior, tuning | What happens off the happy path |
| 4 | Pointers into the code | Where to read the exact rules |

Rules for the layers:

- Put layers 0 and 1 on the index page. A reader who reads nothing else must leave with a correct model.
- Order layer 2 by how data moves. Never order by repository, team, or file tree.
- Introduce one new concept per section. Define a term at its first use, then use that same term every time.
- Open each section with its conclusion. The rest of the section supports it.
- Add a section only if a reader needs it for a later layer or to act. Delete the rest.
- When a page needs more than five or six sections, split it into child pages along stage boundaries.
- Put optional depth in an `<Expandable>` so the main path stays short.

## Step 3: Draw One Diagram per Layer

Use Mermaid code blocks. The docs site renders them in light and dark mode, and reviewers can diff them.

- Layer 1 gets one end-to-end flowchart. Keep it under ten nodes. Name nodes by role ("Relay", "Span storage"), not by class name.
- A layer 2 section gets a diagram only when it shows something that prose can't: an order, a branch, a loop, or a hand-off between two services.
- Zoom, don't repeat. A deeper diagram expands one node of the overview and uses the same node names.
- Label every edge with what moves along it.
- Use `sequenceDiagram` for a hand-off over time, `flowchart` for a pipeline or a decision.
- Follow one concrete example with real numbers through the system. Use the same example on every page.

## Step 4: Separate Design From Code

The code already states the values. The doc states the reasons.

| Belongs in the doc | Belongs in the code only |
| --- | --- |
| Why a stage exists and what breaks without it | Lists of constants, patterns, or IDs |
| The order of stages and why that order | Field-by-field schemas |
| The trade-off a decision accepts | Default values and thresholds |
| The direction in which a failure goes | Task names and schedules |
| Where to find the exact rule | The exact rule |

- Link to a file path and a symbol name. Don't link to line numbers on a moving branch.
- Don't copy a list out of code. The copy goes stale at the next commit and nobody sees it.
- State a number only when the number is the design decision. Name the option or constant that holds it.

## Step 5: Check Each Layer

Read the doc once per layer and stop where that layer stops.

- [ ] Does the first sentence alone tell a newcomer what the system does?
- [ ] Does the overview diagram alone show the full path?
- [ ] Does every section work without a section that comes after it?
- [ ] Does every term have exactly one name?
- [ ] Does every surprising behavior have a stated reason?
- [ ] Is every claim verified against the default branch of the source, not against the old doc?
- [ ] Would the page still be correct after someone changes a constant?

## Anti-Patterns

| Anti-pattern | Fix |
| --- | --- |
| The page opens with a config schema or a JSON example | Open with the purpose and the picture. Link to the schema. |
| One large diagram shows every component and task | One overview diagram, then one zoomed diagram per stage |
| Sections follow the repository layout | Reorder by data flow |
| A copied list of constants or glob patterns | One sentence on what the list is for, and the path to it |
| A history of migrations and old names | Describe the current system. Mention the old path only if a reader still meets it. |
| An early layer simplifies until it is false | Keep the simple statement true. Leave the detail out instead of bending it. |
