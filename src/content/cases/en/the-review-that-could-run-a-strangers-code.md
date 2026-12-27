---
title: "The review that could run a stranger's code"
summary: "A tool that reviews changes ran their tests without checking who had written them. We found it while investigating an alert that pointed at something else. I decided that a stranger's code does not run without a person's yes, and there are tests that hold that rule."
key: "review-stranger-code"
---

## Context

Barrilete is an open set of rules and tools for working with coding agents. One of them reviews proposed changes: it reads the code and runs its tests to check that what the author says is true.

## Problem

Tests are code too. If the change came from a stranger's copy, reviewing it meant running their code on the reviewer's machine, with access to everything that session could read. The tool did not ask or warn.

## How it was found

A public directory flagged the tool with a critical alert for a different reason. I asked an agent to investigate it. The alert was, almost certainly, false. Reading the code to rule it out brought up this risk, which the alert did not mention.

## Decision

Isolating the tests was the most complete option, but also a separate project. I chose a simpler rule: if the change comes from outside, or there is no way to know where it comes from, nothing runs without the yes of a person who already knows what they are risking. Without that yes, the review goes on reading the code and says what was left unchecked.

## How it was checked

The first fix had its tests passing. Another agent reviewed it by weakening the rule on purpose: it changed "do not run them" to "run them", and the tests still passed. It also pointed out that a change could run code before the tests, when its working copy was opened. We reproduced it in a test repository. The second fix closes both gaps.

## What I don't know

We did not try a complete attack, and I have no sign that anyone used this gap. The rule does not isolate anything either: if a person says yes, the code runs with the same permissions as before.

## What I learned

Reviewing code looks like reading, but often it is running. Since then, before automating a review I ask what will run, who wrote it and what it can touch. And a false alarm also deserves someone to look: this one got the place wrong, but it made us read the code.
