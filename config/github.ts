// What GitHub tells every step of a run about it, and the job's token
// when a step passes it on. The report job reads them (lesson 2.8.4).
// Not ShopLab settings, so not in config/settings.ts: on your computer
// they are empty.
export const githubRun = {
  server: process.env.GITHUB_SERVER_URL ?? "https://github.com",
  api: process.env.GITHUB_API_URL ?? "https://api.github.com",
  repository: process.env.GITHUB_REPOSITORY ?? "",
  runId: process.env.GITHUB_RUN_ID ?? "",
  // 1, then 2 after Re-run failed jobs: the same run, tried again
  attempt: Number(process.env.GITHUB_RUN_ATTEMPT ?? "1"),
  event: process.env.GITHUB_EVENT_NAME ?? "",
  branch: process.env.GITHUB_REF_NAME ?? "",
  commit: process.env.GITHUB_SHA ?? "",
  token: process.env.GITHUB_TOKEN ?? "",
};
