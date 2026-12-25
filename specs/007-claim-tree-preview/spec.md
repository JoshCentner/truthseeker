# Feature Specification: Claim Tree Preview

**Feature Branch**: `007-claim-tree-preview` | **Created**: 2026-12-25 | **Status**: Draft for owner review
**Backlog**: TASKS.md F-19 (F-20 follows)

## Goal

Before any evidence work, a person sees how their claim breaks into sub-claims, confirms or fixes
that breakdown, and sees what already exists and roughly what the rest will cost on their own key.

## User Scenarios

1. **See the tree (P1).** I enter a claim and see it as a visual tree of sub-claims.
2. **Confirm it (P1).** I accept, reword, add or remove sub-claims. Nothing further is spent until I
   confirm.
3. **See what exists and what it costs (P1).** Each node is marked existing (with its current band
   and claim id) or new, with a token estimate. Existing nodes cost nothing to reuse.

## Requirements

- **FR-001** The harm gate runs before a tree is generated.
- **FR-002** One model step proposes the tree. It proposes wording only, never a band or evidence.
- **FR-003** Only load-bearing sub-claims, to a depth of at most 2 below the claim. Anything deeper
  shows as "not yet examined".
- **FR-004** The tree is drawn as a tree, not a list, showing depth, existing or new, and estimate.
- **FR-005** Identical wording matches an existing claim automatically (same id). Similar wording is
  only suggested; the person decides whether it is the same claim.
- **FR-006** Estimates show as a range and are labelled unmeasured until F-14 measures real runs.
- **FR-007** No number or percentage for confidence. Show coverage: how many nodes are assessed and
  which unassessed nodes could still change the result. No band is predicted before a run.
- **FR-008** The person's key is never stored, logged or written to a record.
- **FR-009** A confirmed tree can be saved to a file in the repo for a pull request.

## Out of scope

Running the evidence work from the tree, including or excluding nodes, glow and colour highlighting
(F-20), and real depth for causal, predictive and complex-system claims (F-01).

## Success Criteria

- A person can go from a typed claim to a confirmed tree without reading any documentation.
- No tokens beyond the gate and the tree step are used before confirmation.
- Every existing claim with identical wording is shown as existing.

## Assumptions and open decisions

- **Where it runs (decided 2026-12-25).** Locally, from a clone of the repo. No hosted version.
- **Sharing (decided 2026-12-25).** Claims people run are saved to the public repo by pull request.
  This feature saves a confirmed tree to `proposals/`, never to `data/`, because nothing in it has
  been assessed. Turning a completed run into a `data/` record is separate work (TASKS F-21).
- Gemini is the only provider today (F-12). Tree generation needs no search, so it may not need paid
  billing; not verified.
