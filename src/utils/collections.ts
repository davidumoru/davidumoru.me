import { getCollection, type CollectionEntry } from "astro:content";
import type { WorkProject } from "../content.config";

type Status = CollectionEntry<"posts">["data"]["status"];

const byNewest = (a: CollectionEntry<"posts">, b: CollectionEntry<"posts">) =>
  b.data.date.getTime() - a.data.date.getTime();

export async function getPosts(status: Status) {
  const posts = await getCollection(
    "posts",
    (post) => post.data.status === status,
  );
  return posts.sort(byNewest);
}

export async function getPublishedPosts() {
  const posts = await getCollection(
    "posts",
    (post) => post.data.status !== "draft",
  );
  return posts.sort(byNewest);
}

export async function getLiveLab() {
  const experiments = await getCollection(
    "lab",
    (entry) => entry.data.status === "live",
  );
  return experiments.sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );
}

export async function getCaseStudies() {
  const work = await getCollection(
    "work",
    (entry) => entry.data.status === "live",
  );
  return work
    .filter(
      (entry): entry is WorkProject =>
        entry.data.kind === "project" && Boolean(entry.data.caseStudy),
    )
    .sort((a, b) => a.data.order - b.data.order);
}
