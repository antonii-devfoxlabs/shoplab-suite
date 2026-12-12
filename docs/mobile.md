# Mobile

ShopLab is a website. It has no app in a store, so the suite tests it as
a website on a phone: the same tests, the same clients, a phone's
settings (lesson 2.9.9).

## What the suite checks on every run

- `tests/ui/phone-width.spec.ts`: SL-9's "Every page fits a phone screen
  375 px wide without scrolling sideways", on four pages a guest opens.
  The width is the page's own layout, so the file sets the viewport and
  every project checks it: Chromium on every run, Firefox, WebKit and
  the emulated iPhone with the browser matrix (`SHOPLAB_BROWSERS=all`,
  `docs/pipeline.md`).
- The file sets a viewport, never a device. A device brings its engine
  with it: `devices["iPhone SE (3rd gen)"]` opens WebKit, and the
  pipeline's image for pull requests has only Chromium. Devices belong
  to the browser matrix in `playwright.config.ts`.

## Where each mobile risk is checked

| What we want to know                    | Where                               | When                                |
| --------------------------------------- | ----------------------------------- | ----------------------------------- |
| A page fits 375 px                      | Emulated phone, Chromium            | Every run                           |
| A flow works at a phone's size          | The `phone` project                 | At night, with the label `browsers` |
| Safari as Apple ships it                | The iOS Simulator, or a real iPhone | By hand, before a release           |
| Speed, camera, payments on a real phone | A real phone                        | By hand, before a release           |

An emulated phone is a desktop engine with a phone's settings: viewport,
device scale factor, touch and user agent. It is not a phone. Apple
says its simulators do not replicate the performance or features of a
physical device (Xcode's documentation, "Running your app on simulated
or physical devices", read on 12 December 2026).

## If ShopLab gets an app

The tests, the domain and the API clients stay. The page clients become
screen clients, and the core becomes Appium with the phone's own driver
(XCUITest for iOS, UiAutomator2 or Espresso for Android). That is a new
suite beside this one, chosen as Module 10 chooses a tool.
