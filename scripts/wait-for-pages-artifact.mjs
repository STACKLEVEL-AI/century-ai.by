import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";

/** Upload completion can precede visibility in the artifact-list API. */
export async function waitForPagesArtifact({
  apiUrl, repository, runId, artifactId, artifactName, token,
  fetchImpl = fetch, sleep = delay, attempts = 30, intervalMs = 2000,
}) {
  if (![apiUrl, repository, runId, artifactId, artifactName, token].every(Boolean)) {
    throw new Error("Missing Pages artifact readiness configuration");
  }
  const endpoint = `${apiUrl.replace(/\/$/, "")}/repos/${repository}/actions/runs/${runId}/artifacts?per_page=100`;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const response = await fetchImpl(endpoint, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: AbortSignal.timeout(10000),
    });
    if (response.ok) {
      const { artifacts = [] } = await response.json();
      const matches = artifacts.filter(artifact => artifact.name === artifactName && !artifact.expired);
      if (matches.length > 1) throw new Error("Ambiguous Pages artifact name for this attempt");
      if (matches.length === 1 && String(matches[0].id) === String(artifactId)) return matches[0];
    } else if (response.status < 500 && response.status !== 429) {
      throw new Error(`Pages artifact metadata request failed: HTTP ${response.status}`);
    }
    if (attempt + 1 < attempts) await sleep(intervalMs);
  }
  throw new Error("Uploaded Pages artifact did not become visible before the readiness timeout");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const artifact = await waitForPagesArtifact({
      apiUrl: process.env.GITHUB_API_URL,
      repository: process.env.GITHUB_REPOSITORY,
      runId: process.env.GITHUB_RUN_ID,
      artifactId: process.env.PAGES_ARTIFACT_ID,
      artifactName: process.env.PAGES_ARTIFACT_NAME,
      token: process.env.GH_TOKEN,
    });
    console.log(`Pages artifact ${artifact.id} is available for deployment.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
