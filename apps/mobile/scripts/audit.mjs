// Runs `npm audit` on everything installed, so build and test tools are checked too, and fails on any vulnerable package that is not accepted, with a reason,
// in audit-exceptions.json (decision 0030). An exception also fails once its review date
// has passed, if the package is now reached some other way, or once it is no longer needed,
// so the list never quietly grows stale.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const run = (args) => {
  const result = spawnSync("npm", args, { encoding: "utf8" });
  if (!result.stdout)
    throw new Error(`npm ${args.join(" ")} failed: ${result.stderr}`);
  return JSON.parse(result.stdout);
};

const { accepted } = JSON.parse(
  readFileSync(new URL("../audit-exceptions.json", import.meta.url), "utf8"),
);
const found = run(["audit", "--json"]).vulnerabilities ?? {};
const today = new Date().toISOString().slice(0, 10);
const problems = [];

// Only packages with an advisory of their own. The others are listed by npm because they
// depend on one of these, and are covered by its exception.
const vulnerable = Object.entries(found).filter(([, advisory]) =>
  advisory.via.some((cause) => typeof cause === "object"),
);

for (const [name, advisory] of vulnerable) {
  const exception = accepted.find((e) => e.package === name);
  if (!exception) {
    problems.push(`${name}: ${advisory.severity} vulnerability, not accepted.`);
    continue;
  }
  if (exception.review_by < today) {
    problems.push(
      `${name}: the exception was due for review on ${exception.review_by}.`,
    );
  }
  const parents = run(["query", `:has(> [name="${name}"])`]).map((p) => p.name);
  const others = parents.filter((p) => !exception.only_through.includes(p));
  if (others.length > 0) {
    problems.push(
      `${name}: now also used by ${others.join(", ")}, which the exception does not cover.`,
    );
  }
  console.log(
    `Accepted until ${exception.review_by}: ${name}. ${exception.reason}`,
  );
}
for (const exception of accepted) {
  if (!vulnerable.some(([name]) => name === exception.package)) {
    problems.push(
      `${exception.package}: no longer vulnerable. Remove its exception.`,
    );
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("No vulnerabilities beyond the accepted ones.");
