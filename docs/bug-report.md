# Writing a bug report

A red test whose cause is the shop (lesson 9.3) becomes a bug report.
The developer who reads it does not run this suite. So write it in the
shop's words: what a person does and sees, never a file, a line or a
locator.

Copy the template, fill in every part, and send it with the evidence.

## The template

```text
Title:      <what goes wrong>, <on which page or action>

Build:      <the build in the shop's footer, and the shop's address>
Browser:    <the browser, and the computer's system>
When:       <the date and time of the run, with the time zone>

Steps:
1. <the fewest steps a person follows to see it>

Expected:   <what should happen, and the story that says so>
Actual:     <what happened, the page's words copied exactly>
How often:  <X of N runs>

Evidence:   <the screenshot, trace.zip, and the failed request:
            its method, address and status>
```

## Before you send it

- [ ] The story says the shop is wrong (lesson 9.3). If the shop does
      what its story says, the test is wrong: fix it, and send nothing.
- [ ] Every step is needed: take any one away, and the fault is gone.
- [ ] You followed the steps once more, and the fault came back.
- [ ] One fault per report.
- [ ] The trace holds every cookie the page sent, including a signed-in
      customer's session. Attach it only where your team keeps its
      reports.
