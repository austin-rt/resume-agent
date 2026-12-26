// Made-up texts, the same on every run.
export function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
const topics = {
  checkout: "checkout payment card stripe order cart refund price invoice latency conversion funnel",
  mobile: "ios android react native push notification app store release crash offline simulator",
  infra: "terraform aws lambda deploy pipeline rollback container cluster alert incident region",
  data: "postgres index query migration schema replica warehouse report dashboard metric batch",
  people: "mentor hire interview onboarding review promotion feedback lead team sprint planning",
  design: "accessibility component contrast token storybook layout typography animation figma theme",
};
const glue = "the a we then after with for and moved fixed built wrote measured shared because it was in on by team week customer".split(" ");
export function text(i, words) {
  const r = rng(i * 7919 + 17), names = Object.keys(topics), a = topics[names[i % 6]].split(" "), b = topics[names[Math.floor(r() * 6)]].split(" ");
  const out = [];
  while (out.length < words) { const x = r(); const from = x < 0.25 ? a : x < 0.35 ? b : glue; out.push(from[Math.floor(r() * from.length)]); }
  return out.join(" ") + ".";
}
export const queries = [
  "reduced checkout latency and payment failures", "shipped a react native app to both stores",
  "led an incident and rolled back a deploy", "mentored engineers and ran interviews", "made components accessible with design tokens",
  "tuned a slow postgres query", "planned a sprint with the team", "fixed a crash in the offline simulator",
];
