import { useState, useCallback, useEffect } from "react";
import type { CostBreakdownNode } from "../types/costBreakdown";
import {
  costAttributesApi,
  mapOrganizationsToNodes,
  mapTeamsToNodes,
  mapProjectsToNodes,
  mapUsersToNodes,
} from "@/lib/costAttributesApi";

function setChildrenAtPath(
  root: CostBreakdownNode,
  path: CostBreakdownNode[],
  newChildren: CostBreakdownNode[]
): CostBreakdownNode {
  if (path.length === 0 || root.id !== path[0].id) return root;
  if (path.length === 1) return { ...root, children: newChildren };
  const next = (root.children ?? []).find((c) => c.id === path[1].id);
  if (!next) return root;
  const updated = setChildrenAtPath(next, path.slice(1), newChildren);
  const children = (root.children ?? []).map((c) => (c.id === next.id ? updated : { ...c }));
  return { ...root, children };
}

export function useCostBreakdown() {
  const [tree, setTree] = useState<CostBreakdownNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingChildren, setLoadingChildren] = useState(false);
  const [range, setRange] = useState("30d");

  const loadRoot = useCallback(async () => {
    setLoading(true);
    try {
      const res = await costAttributesApi.getOrganizations();
      const orgNodes = mapOrganizationsToNodes(res);
      const firstOrgName = orgNodes[0]?.name ?? "Organization Total";
      const rootMetrics = {
        cost: orgNodes.reduce((s, n) => s + n.metrics.cost, 0),
        tokens: orgNodes.reduce((s, n) => s + n.metrics.tokens, 0),
        loc: orgNodes.reduce((s, n) => s + n.metrics.loc, 0),
        requests: 0,
        errors: 0,
      };
      const root: CostBreakdownNode = {
        id: "root",
        name: firstOrgName,
        type: "organization",
        metrics: rootMetrics,
        children: orgNodes,
      };
      setTree(root);
    } catch {
      setTree({
        id: "root",
        name: "Organization Total",
        type: "organization",
        metrics: { cost: 0, tokens: 0, loc: 0, requests: 0, errors: 0 },
        children: [],
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const loadChildren = useCallback(
    async (node: CostBreakdownNode, path: CostBreakdownNode[]): Promise<CostBreakdownNode[]> => {
      setLoadingChildren(true);
      try {
        if (node.type === "organization") {
          const res = await costAttributesApi.getTeams(node.name);
          const nodes = mapTeamsToNodes(res);
          setTree((prev) => (prev ? setChildrenAtPath(prev, path, nodes) : prev));
          return nodes;
        }
        if (node.type === "team") {
          const org = path[1];
          if (!org) return [];
          const res = await costAttributesApi.getProjects(org.name, node.id);
          const nodes = mapProjectsToNodes(res);
          setTree((prev) => (prev ? setChildrenAtPath(prev, path, nodes) : prev));
          return nodes;
        }
        if (node.type === "project") {
          const org = path[1];
          const team = path[2];
          if (!org || !team) return [];
          const res = await costAttributesApi.getUsers(org.name, team.id, node.name);
          const nodes = mapUsersToNodes(res);
          setTree((prev) => (prev ? setChildrenAtPath(prev, path, nodes) : prev));
          return nodes;
        }
        return [];
      } finally {
        setLoadingChildren(false);
      }
    },
    []
  );

  useEffect(() => {
    loadRoot();
  }, [loadRoot]);

  return { tree, loading, loadingChildren, range, setRange, loadChildren, loadRoot };
}
