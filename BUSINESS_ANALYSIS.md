# Primary action buttons

## Requirement

The **Explore my work**, **Download CV**, and **Send message** actions must
share one consistent, clearly visible primary-button design in both light and
dark themes.

## Acceptance scenarios

1. **Consistent color and visibility:** In light and dark themes, all three
   actions use matching background and text colors, with at least 4.5:1 text
   contrast. The Send message button background also contrasts with its footer
   surface by at least 3:1.
2. **Consistent design:** All three actions share the same typography,
   dimensions, spacing, border treatment, and alignment.

Both scenarios are covered by the Playwright regression test
`Verify that the three primary actions share a visible design in light and dark themes`
in [regression.spec.js](./e2e-test/tests/regression.spec.js).
