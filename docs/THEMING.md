# Light and dark theme

The app has two themes, **light** and **dark**, and a third choice, **match my device**. The switch is in the top bar
(and in the account menu on phones). The choice is kept in `localStorage` (`cp-theme`).

## How it works

* `<html data-theme="light|dark">` is set before the first paint by a tiny script in `<head>`
  (`THEME_BOOT_SCRIPT` in `src/components/providers/theme-provider.tsx`), so there is no flash of the wrong theme.
* `ThemeProvider` keeps the choice, follows the operating system while it is "match my device", and tells the toasts.
* `src/app/globals.css` holds both palettes. The semantic tokens (`--background`, `--card`, `--border`, `--primary`,
  `--muted-foreground`, ...) and the surface tokens (`--shadow-card`, `--surface-sheen`, `--field-bg`, `--btn-from`, ...)
  are defined once per theme.
* The pages use Tailwind's `stone-*` greys and the status colours (`emerald`, `amber`, `red`, `sky`, ...). Those colour
  variables are re-pointed per theme, so `text-stone-900` is near-white in dark and near-black in light without any page
  changing. In dark, `stone-50` is the darkest surface and `stone-900` is body text. In light it is the usual way round.
* The landing, login and signup pages use `.theme-paper`, which is always light.

## Writing a component

* Prefer tokens: `bg-card`, `border-border`, `text-foreground`, `text-muted-foreground`, `text-primary`.
* For a faint tint that works in both themes use the foreground colour: `bg-foreground/[0.04]` (not `bg-white/[0.04]`).
* For a link colour use `text-[var(--link)]`, not a fixed blue.
* `dark:` follows the attribute, so `dark:bg-stone-300` applies only in the dark theme.
* Charts: use `className="text-foreground/10"` on grid lines with `stroke="currentColor"`.

## Checking a page

Switch themes and look at the page in both. A quick contrast check you can paste into the browser console lives in the
git history of this change; the rule of thumb is that secondary text should be `stone-500` or darker in light mode.
