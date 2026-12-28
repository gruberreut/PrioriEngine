## 96. Validate forms as the user types, with Save disabled until valid (`form-validation-as-you-type`)

Raised by the user while planning § 10.23. Forms check their fields while the user fills them in, and Save stays disabled until every required field is valid. This is the usual behavior of form pages, and `apps/web/guidelines/STORE_BEST_PRACTICES.md` § 7 already says the form checks as the user types.

**Current state (confirmed by reading the code):** `TaskCreationForm` is the app's only form. It checks the title, the due date of an urgent task and, since § 10.23, the context only when Save is pressed: each missing field shows its error and nothing is submitted. Save is never disabled for missing input. Since § 10.23, a `required` `Select` validates itself: it shows its error once the user closes it without a pick, or when the form runs the browser's check (`form.checkValidity()`), and reports its validity through `onValidityChange`. The form still checks its own rules on Save, such as "a context unless one is inherited". `TextInput` only takes an `error` prop from the form.

**Open questions:**
- A disabled button doesn't say why it's disabled, and keyboard users can't focus it. Decide when a required field shows its error (once the user leaves it empty, or from the start), so a disabled Save never appears without one.
- Whether `TextInput` validates itself the same way as `Select`. It is a native field, so `required` alone lets the browser's form check reach it.
- Whether a shared `Form` component, or a hook such as `useFormValidation`, is worth it. With one form in the app it would have a single user. The next forms are renaming a context (§ 42) and signing in (§ 34), and they would show which behavior is really shared.

### 1. Define the user experience

- [ ] Decide when each field shows its error, and when Save is disabled
- [ ] Decide whether `TextInput` gets a `required` prop like `Select`'s, and whether required fields get a visual marker on the label. `Select` has none yet, and its trigger is a button, which can't carry `aria-required`
- [ ] Get the behavior reviewed and approved

### 2. Tech design

- [ ] Decide where validation lives: in each form, in a shared hook, or in a `Form` component. Wait for a second form if one isn't being built yet
- [ ] Write a decision record (`AGENTS.md` § Decision Records) if the decision needs one

### 3. Implementation

- [ ] Apply it to `TaskCreationForm`, with tests, replacing the check on Save
- [ ] Review the changed components in Storybook — approved
