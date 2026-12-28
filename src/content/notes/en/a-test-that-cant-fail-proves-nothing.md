---
title: "A test that can't fail proves nothing"
summary: "A passing test can mean two things: the code works, or the test isn't looking. From the outside they look the same."
key: "test-that-cannot-fail"
draft: false
date: 2026-12-28
topic: agents
---

A passing test can mean two things: the code works, or the test isn't looking. From the outside they look the same.

**The case.** Barrilete copies a project's notes so its agents can read them. One rule of that copy is to leave links out, because a link can point to another project's notes.

The code followed the rule and had its test:

```bash
[ ! -L "$copy/link" ]   # "does not copy a link"
```

It passed. During the review, an agent removed the protection on purpose and ran everything again. **All 209 cases still passed.**

Without the protection, the program followed the link and copied the other project's content as a regular file. The test asked "is there a link?". There wasn't. There was something worse: the text that should not have been there.

**The mistake.** The test checked the shape, not the damage. The right question was whether another project's content had arrived:

```bash
[ -f "$copy/note" ]       # the copy was made
[ ! -e "$copy/link" ]
[ ! -L "$copy/link" ]
! grep -rq "Fact from another project" "$copy"
```

**The practice.** For each test that protects something important:
1. Break what it protects, on purpose.
2. Run the test.
3. If it still passes, fix the test before anything else.

It is a manual version of what is known as *mutation testing*. You don't need it everywhere: start with what you can't afford to have fail.

**Why it matters more with agents.** An agent can write the code and its tests in the same session. If it misread the problem, it can misread it the same way on both sides, and everything passes. That is why Barrilete asks to see the test fail before the code is written, and another session reviews it afterwards.

**The limit.** Breaking the code shows that a test detects *that* break. It does not show that you have all the tests you need.
