---
title: "The question that got lost when we switched chats"
summary: "We swapped an agent's chat for a clean one. All the work moved over, except a question nobody was going to answer."
key: "lost-question"
date: 2026-12-26
topic: agents
---

An agent's context fills up. When it does, the simplest thing is to start a clean chat. The problem is what stays in the old one.

**The case.** In Barrilete, each agent has a role and they talk in a shared room, inside Orca. The coordinator's chat had passed 300,000 tokens, so we closed it and opened a new one.

Before that, we wrote down everything in progress. Orca did its part too: it handed over the tasks, the agents still working and the scheduled alerts. It looked complete.

One question was missing. The coordinator had asked it to another agent, which ended its turn without answering. The notice that there was no answer went to the closed chat. **The new chat didn't know it was waiting for anything.** We found it by reading the message inbox by hand.

**The mistake.** We had saved what the agent was doing, but not what it was waiting for. You notice a half-done task. You don't notice a lost wait: it gives no error, only silence.

**The practice.** Before closing a chat:
1. Write down the work in progress outside the conversation, with the next step.
2. List the questions it asked that still have no answer.
3. In the new chat, check that list again and resend only what is still pending.

We turned it into a procedure, with a script that builds the list. The first version had a mistake of its own: if the other agent said "still on it", it counted the question as answered. The review caught it.

**What I take from it.** A conversation is for thinking, not for keeping the state of the work. If closing a chat scares you, something important lives only there.

**The limit.** The script knows whether someone replied, not whether they replied with what was needed. That still has to be read.
