/**
 * Many buttons are greyed out for a reason the rules give, like "Not enough
 * copper" (the rules' `can...` functions return that reason, or null when the
 * player can go ahead). Hovering the greyed-out button shows the reason.
 *
 * disabledFor turns that reason into the two button props that do this, so
 * each button can write `{...disabledFor(reason)}` instead of repeating both.
 */

/** `disabled` and its hover `title` for a button the rules refuse with `reason` (null: the button works). */
export const disabledFor = (reason: string | null): { disabled: boolean; title: string | undefined } => {
  return { disabled: reason !== null, title: reason ?? undefined }
}
