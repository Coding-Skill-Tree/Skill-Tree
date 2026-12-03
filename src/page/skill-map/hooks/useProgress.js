import { useCallback, useEffect, useState } from "react";
import {
  STORAGE_KEY,
  allNodes,
  completeNode,
  createNodeIndex,
  sanitizeProgress,
  startNode,
} from "../lib/progress.js";

const defaultNodeById = createNodeIndex(allNodes);

function loadProgress() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : {};
  } catch {
    return {};
  }
}

export function useProgress(nodes = allNodes, nodeById = defaultNodeById) {
  const [progress, setProgress] = useState(loadProgress);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    if (nodes.length) {
      setProgress((previous) => sanitizeProgress(previous, nodes));
    }
  }, [nodes, nodeById]);

  useEffect(() => {
    if (!nodes.length) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [nodes, progress]);

  const start = useCallback(
    (id) => setProgress((previous) => startNode(previous, id, nodeById)),
    [nodeById],
  );
  const complete = useCallback(
    (id) => setProgress((previous) => completeNode(previous, id, nodeById)),
    [nodeById],
  );
  const reset = useCallback(() => setProgress({}), []);

  return { progress, storageError, start, complete, reset };
}
