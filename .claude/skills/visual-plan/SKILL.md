---

name: visual-plan
description: Turn a plan into a visual design-doc page that anyone can follow, with user journeys, flows, sequences and before and after. Use whenever outlining a plan, design or implementation approach for Tarry.
---

Every plan gets one private Claude page. It helps people decide, and never replaces their approval.

1. **Know the facts first.** Read the code. Settle open choices with the person. Use real names and numbers only.
2. **Say it in one sentence:** what will be different, and for whom. That is the title.
3. **Pick the pictures that explain it.** Use two to five, each making one point:

   | To show                          | Draw                                             |
   | -------------------------------- | ------------------------------------------------ |
   | What someone goes through        | Journey, step by step, marking where they decide |
   | Who talks to whom, in what order | Sequence                                         |
   | Choices and outcomes             | Flow with labelled arrows                        |
   | How something changes status     | States                                           |
   | What improves                    | Before and after, side by side                   |
   | Screens                          | Simple mock-ups with Tarry's look                |
   | Order of work                    | Branch or phase stack, with progress             |
   | Amounts                          | A chart, only with measured numbers              |

4. **Put it in this order:** the idea and its main picture, how it feels to use, how it works, edge cases and risks, steps, how we'll check it, what the person must decide.
5. **Write for someone new.** Plain words, short lines, no unexplained terms. Technical detail comes last.
6. **Make it look like Tarry:** values from `packages/ui/src/themes/tokens.css`, light and dark, readable on a phone. Look at it in both sizes before sharing.
7. **Create it** with the Claude artifact tools, following their guide. Without them, write one HTML file and give its path. No secrets or personal details.
8. **Ask for approval** in the chat. In plan mode, where pages can't be created, put the diagrams in the plan file and make the page right after approval.
9. **Keep one page per piece of work.** Update its progress and any change of plan.
