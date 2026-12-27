---
title: "The valid payment the system could refund"
summary: "In an in-person payments system, two notices about the same payment could end in a wrong refund. An agent's review found it before the merge. I decided the new rule, and a test covers the case."
key: "valid-payment"
---

**In short.** In an in-person payments system, two notices about the same payment could end in a wrong refund. An agent's review found it before the merge. I decided the new rule, and a test covers the case.

**Context.** The system already took payments one way and was adding another: a card terminal. Agents wrote and reviewed the code; I defined the process, made the decisions and did the merge.

**Problem.** The payment provider could report the same charge twice, with different identifiers. The system took the second notice for a duplicate charge and refunded it, even if the purchase had already been handed over.

**Why it happened.** The rule was reasonable when it was written, because the terminal was not used in that flow yet. Once it was added, the rule stopped being true and no test showed it.

**Decision.** There were two ways out: accept the risk in writing, or treat both notices as one payment. I chose the second. The agent did not make that call on its own because it changed a documented business rule.

**Result.** Failing tests came first, with the notices in both possible orders, and then the fix. It was merged with the full suite passing, less than an hour after the review.

**What I don't know.** The error was reproduced with a simulated provider, not with a real terminal. I can't claim it prevented an actual loss.

**What I learned.** Rules expire too. This one was right when it was written and stopped being right when the system gained a new way to take payments. Since then, when I add a case, I don't only ask whether the new code works: I ask which old rules assumed that case didn't exist.
