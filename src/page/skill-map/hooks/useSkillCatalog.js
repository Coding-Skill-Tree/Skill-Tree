import { useCallback, useEffect, useState } from "react";
import { getSkillCatalogErrorMessage, loadSkillCatalog } from "../lib/catalog.js";
import { toSkillNodes } from "../lib/skillNodes.js";

const REQUEST_TIMEOUT_MS = 12000;

export function useSkillCatalog() {
  const [requestKey, setRequestKey] = useState(0);
  const [state, setState] = useState({
    status: "loading",
    catalog: null,
    skillNodes: [],
    errorMessage: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeoutId = window.setTimeout(() => {
      controller.abort();
      if (active) {
        setState({
          status: "error",
          catalog: null,
          skillNodes: [],
          errorMessage: "技能資料載入逾時，請重新載入。",
        });
      }
    }, REQUEST_TIMEOUT_MS);

    loadSkillCatalog(controller.signal)
      .then((catalog) => {
        if (active && !controller.signal.aborted) {
          const skillNodes = toSkillNodes(catalog);
          setState({
            status: skillNodes.length ? "ready" : "empty",
            catalog,
            skillNodes,
            errorMessage: null,
          });
        }
      })
      .catch((error) => {
        if (active && !controller.signal.aborted) {
          setState({
            status: "error",
            catalog: null,
            skillNodes: [],
            errorMessage: getSkillCatalogErrorMessage(error),
          });
        }
      })
      .finally(() => window.clearTimeout(timeoutId));
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [requestKey]);

  const retry = useCallback(() => {
    setState({ status: "loading", catalog: null, skillNodes: [], errorMessage: null });
    setRequestKey((key) => key + 1);
  }, []);

  return { ...state, retry };
}
