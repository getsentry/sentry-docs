---
name: progressive-disclosure
description: Explain complex technical content in layers, so a reader can stop after each layer with a correct model. Use to write or restructure an architecture page, a system overview, an internals page in develop-docs/, or an explanation that includes more than one service or repository. Use for requests such as "simplify this page", "make this high level", "explain end to end", "rehaul this doc", or when a page starts with detail and the reader loses the overview. Do NOT use for API reference, SDK setup guides, how-to guides, or changelogs.
---

# Progressive Disclosure for Technical Explanations

A reader arrives with one question and little time. Give the full system in one sentence, then in one picture, then stage by stage. Each layer MUST be true without the layers after it. A later layer adds detail. It does not correct an earlier layer.

## Step 1: Build the Model Before You Write

Read the source of each service that the topic includes. Then answer these questions in notes, not in the doc:

1. What goes in, what comes out, and which part makes the decisions between them?
2. Through which stages does the data go, in the sequence in which the system runs them?
3. At each stage, which decision is not obvious to a new engineer, and what is the reason for it?
4. How does the system fail, and in which direction?
5. How can an operator see that the system operates correctly?

If you cannot write a one-sentence answer to question 1, you do not understand the system. Continue to read.

## Step 2: Write for a Reader Who Does Not Know the System

Assume that the reader knows software but not this system, its services, or its words.

- Start the index page with the problem that the system solves, in the words of a user.
- Give a short table of the words that the reader needs, before you use them.
- Build the system one problem at a time. Start with the simplest version that can work. Then show a problem of that version, and add the part that solves it.
- Introduce each part with the problem that it solves. Do not introduce a part with its name or its implementation.
- Start each page with one paragraph that says what the page explains and gives the answer in short.
- Give a small example with numbers for each idea that has numbers.
- Explain each term at its first use on each page, in one clause.
- Put the detail that only a developer of the system needs in a `Detail for Developers` section at the end, in `<Expandable>` blocks.

## Step 3: Arrange the Layers

| Layer | Content | The reader can stop here and know |
| --- | --- | --- |
| 0 | One sentence | The function of the system and the reason for it |
| 1 | One diagram of the full path, with a short paragraph | The parts and the data that moves between them |
| 2 | One section or page for each stage, in the sequence of the data flow | How each stage makes its decision, and the reason |
| 3 | Unusual cases, failure behavior, adjustment | The behavior outside the usual path |
| 4 | References to the code | Where to read the exact rules |

Rules for the layers:

- Put layer 0 and layer 1 on the index page. A reader who reads only this page must get a correct model.
- Arrange layer 2 by the data flow. Do not arrange it by repository, team, or file tree.
- Introduce one new concept in each section.
- Define a term when you use it for the first time. Then always use the same term.
- Start each section with its conclusion. The remaining text gives the evidence.
- Add a section only if the reader needs it for a later layer or for an action. Delete the others.
- When a page has more than six sections, divide it into child pages, one for each stage.
- Put optional detail in an `<Expandable>` to keep the primary path short.

## Step 4: Draw One Diagram for Each Layer

Use Mermaid code blocks. The docs site shows them in light mode and dark mode, and a reviewer can see their changes in a diff.

- Give layer 1 one flowchart of the full path. Use fewer than ten nodes.
- Give each node the name of its role, such as "Relay" or "Span storage". Do not use class names.
- Give a layer 2 section a diagram only when the diagram shows a sequence, a branch, a loop, or a transfer between two services.
- Make a deeper diagram show one node of the overview in more detail. Use the same node names.
- Put a label on each edge. The label names the data that moves along the edge.
- Use `sequenceDiagram` for a transfer in time. Use `flowchart` for a pipeline or a decision.
- Follow one example with real numbers through the system. Use the same example on each page.

## Step 5: Keep Design and Code Apart

The code contains the values. The doc gives the reasons.

| Put in the doc | Keep only in the code |
| --- | --- |
| The reason for a stage and the effect of its absence | Lists of constants, patterns, or IDs |
| The sequence of the stages and the reason for it | Schemas with all their fields |
| The cost that a decision accepts | Default values and thresholds |
| The direction of a failure | Task names and schedules |
| The location of the exact rule | The exact rule |

- Refer to a file path and a symbol name. Do not refer to line numbers on a branch that changes.
- Do not copy a list from the code. The copy becomes incorrect at the next commit, and no one sees it.
- Give a number only when the number is the design decision. Then name the option or the constant that contains it.

## Step 6: Write in Simplified Technical English

Write the text to the rules of ASD-STE100, Simplified Technical English. A layered structure does not help if the sentences are hard to read.

- Use a maximum of 25 words in a descriptive sentence and 20 words in an instruction.
- Write one instruction in each sentence.
- Use the active voice. Name the service that does the action.
- Use one word for one meaning. Do not use a noun as a verb.
- Use simple verb forms: the simple present, the simple past, the simple future, the infinitive, and the imperative.
- Do not use an "-ing" word as a verb. Use it only in a technical name, such as "Dynamic Sampling".
- Use a maximum of three words in a noun cluster.
- Use a vertical list for a set of conditions or items.

## Step 7: Examine Each Layer

Read the doc one time for each layer, and stop at the end of that layer.

- [ ] Does the first sentence alone tell a new reader the function of the system?
- [ ] Can a reader who does not know the services understand the index page without a different page?
- [ ] Does each part appear after the problem that it solves?
- [ ] Does the overview diagram alone show the full path?
- [ ] Can the reader understand each section without a later section?
- [ ] Does each term have only one name?
- [ ] Does each behavior that is not obvious have a reason?
- [ ] Does each statement agree with the default branch of the source, and not only with the old doc?
- [ ] Does the page stay correct after a constant changes?

## Anti-Patterns

| Anti-pattern | Correction |
| --- | --- |
| The page starts with a config schema or a JSON example. | Start with the purpose and the picture. Refer to the schema. |
| One large diagram shows each component and each task. | Draw one overview diagram, then one detailed diagram for each stage. |
| The sections follow the repository structure. | Arrange them by the data flow. |
| The page contains a copy of a list of constants or glob patterns. | Write one sentence about the purpose of the list, and give its path. |
| The page tells the history of migrations and old names. | Describe the current system. Refer to an old path only if a reader can still find it in use. |
| The text is correct and short, but it uses words that it did not explain. | Add the words table, and explain each term at its first use. |
| The page describes the parts before the reader knows the problem. | Start with the problem. Add one part for each problem. |
| An early layer is so simple that it is false. | Keep the simple statement true. Omit the detail. |
