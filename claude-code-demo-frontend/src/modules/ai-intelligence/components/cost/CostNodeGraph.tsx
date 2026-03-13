import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import type { CostBreakdownNode } from "../../types/costBreakdown";
import { CostNodeCard } from "./CostNodeCard";
import { ChevronRight, Home, Loader2 } from "lucide-react";

type PathEntry = { id: string; name: string; type: CostBreakdownNode["type"] };

function getNodeAtPath(root: CostBreakdownNode, pathIds: string[]): CostBreakdownNode | null {
  if (pathIds.length === 0 || pathIds[0] !== root.id) return root;
  let node: CostBreakdownNode = root;
  for (let i = 1; i < pathIds.length; i++) {
    const next = (node.children ?? []).find((c) => c.id === pathIds[i]);
    if (!next) return node;
    node = next;
  }
  return node;
}

interface CostNodeGraphProps {
  tree: CostBreakdownNode;
  searchQuery: string;
  loadChildren?: (node: CostBreakdownNode, path: CostBreakdownNode[]) => Promise<CostBreakdownNode[]>;
  loadingChildren?: boolean;
}

function nodeMatchesSearch(node: CostBreakdownNode, query: string): boolean {
  const q = query.toLowerCase();
  if (node.name.toLowerCase().includes(q)) return true;
  if (node.children) return node.children.some((c) => nodeMatchesSearch(c, q));
  return false;
}

function canExpand(node: CostBreakdownNode): boolean {
  return node.type === "organization" || node.type === "team" || node.type === "project";
}

export function CostNodeGraph({
  tree,
  searchQuery,
  loadChildren,
  loadingChildren = false,
}: CostNodeGraphProps) {
  const [path, setPath] = useState<PathEntry[]>([{ id: tree.id, name: tree.name, type: tree.type }]);
  const hasInitialExpandDone = useRef(false);

  // Initially show the first organization with its teams (when API returned orgs with nested teams)
  useEffect(() => {
    if (hasInitialExpandDone.current) return;
    const firstOrg = tree.children?.[0];
    if (firstOrg && (firstOrg.children?.length ?? 0) > 0) {
      hasInitialExpandDone.current = true;
      setPath([
        { id: tree.id, name: tree.name, type: tree.type },
        { id: firstOrg.id, name: firstOrg.name, type: firstOrg.type },
      ]);
    }
  }, [tree.id, tree.name, tree.type, tree.children]);

  const pathIds = useMemo(() => path.map((p) => p.id), [path]);
  const currentNode = useMemo(() => getNodeAtPath(tree, pathIds), [tree, pathIds]);
  const hasChildren = (currentNode.children?.length ?? 0) > 0;
  const expandable = canExpand(currentNode);

  const pathNodesForLoad = useMemo(
    () => pathIds.map((_, i) => getNodeAtPath(tree, pathIds.slice(0, i + 1))!).filter(Boolean),
    [tree, pathIds]
  );

  const drillDown = useCallback(
    async (child: CostBreakdownNode) => {
      const existingChildren = child.children;
      if (existingChildren && existingChildren.length > 0) {
        setPath((prev) => [...prev, { id: child.id, name: child.name, type: child.type }]);
        return;
      }
      if (child.type === "user") return;
      if (loadChildren) {
        await loadChildren(child, [...pathNodesForLoad, child]);
        setPath((prev) => [...prev, { id: child.id, name: child.name, type: child.type }]);
      }
    },
    [loadChildren, pathNodesForLoad]
  );

  const navigateTo = useCallback((index: number) => {
    setPath((prev) => prev.slice(0, index + 1) as PathEntry[]);
  }, []);

  const filteredChildren = searchQuery
    ? currentNode.children?.filter((c) => nodeMatchesSearch(c, searchQuery))
    : currentNode.children;

  const isLoadingNode = loadingChildren && expandable && (currentNode.children?.length ?? 0) === 0;

  return (
    <div className="w-full min-w-0 space-y-6">
      {path.length > 1 && (
        <nav className="flex items-center gap-1.5 flex-wrap">
          {path.map((entry, i) => {
            const isLast = i === path.length - 1;
            return (
              <span key={entry.id} className="flex items-center gap-1.5">
                {i === 0 ? (
                  <button
                    type="button"
                    onClick={() => navigateTo(0)}
                    className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-md hover:bg-muted/60"
                  >
                    <Home className="w-3 h-3" />
                    <span>{entry.name}</span>
                  </button>
                ) : !isLast ? (
                  <button
                    type="button"
                    onClick={() => navigateTo(i)}
                    className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-md hover:bg-muted/60"
                  >
                    {entry.name}
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-foreground px-2 py-1">{entry.name}</span>
                )}
                {!isLast && <ChevronRight className="w-3 h-3 text-muted-foreground/50" />}
              </span>
            );
          })}
        </nav>
      )}

      <div key={currentNode.id} className="flex justify-center">
        <CostNodeCard
          node={currentNode}
          expanded={true}
          hasChildren={hasChildren || (expandable && !!loadChildren)}
          onToggle={() => path.length > 1 && navigateTo(path.length - 2)}
          isRoot={path.length === 1}
        />
      </div>

      {isLoadingNode && (
        <div className="flex justify-center items-center gap-2 py-4 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">Loading…</span>
        </div>
      )}

      {!isLoadingNode && filteredChildren && filteredChildren.length > 0 && (
        <div className="flex flex-col items-center">
          {/* Vertical connector from current node to rail — line + arrow */}
          <svg
            className="shrink-0"
            width={24}
            height={36}
            viewBox="0 0 24 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <marker
                id="arrow-down-graph"
                markerWidth="10"
                markerHeight="8"
                refX="5"
                refY="4"
                orient="auto"
              >
                <path
                  d="M2 2 L8 4 L2 6 Z"
                  fill="hsl(var(--primary) / 0.6)"
                  stroke="hsl(var(--primary) / 0.5)"
                  strokeWidth="0.5"
                />
              </marker>
            </defs>
            <line
              x1="12"
              y1="0"
              x2="12"
              y2="28"
              stroke="hsl(var(--primary) / 0.5)"
              strokeWidth="2"
              strokeLinecap="round"
              markerEnd="url(#arrow-down-graph)"
            />
          </svg>

          {/* Horizontal rail connecting all children — full width */}
          <div className="w-full">
            <svg
              className="w-full"
              height={12}
              viewBox="0 0 400 12"
              preserveAspectRatio="none"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <line
                x1="0"
                y1="6"
                x2="400"
                y2="6"
                stroke="hsl(var(--primary) / 0.5)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Child nodes with vertical connectors (line + arrow to each card) — full width wrap */}
          <div className="flex flex-wrap justify-center gap-4 pt-0 w-full">
            {filteredChildren.map((child) => (
              <div key={child.id} className="flex flex-col items-center">
                <svg
                  className="shrink-0"
                  width={24}
                  height={28}
                  viewBox="0 0 24 28"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <marker
                      id={`arrow-to-child-${child.id}`}
                      markerWidth="10"
                      markerHeight="8"
                      refX="5"
                      refY="4"
                      orient="auto"
                    >
                      <path
                        d="M2 2 L8 4 L2 6 Z"
                        fill="hsl(var(--primary) / 0.6)"
                        stroke="hsl(var(--primary) / 0.5)"
                        strokeWidth="0.5"
                      />
                    </marker>
                  </defs>
                  <line
                    x1="12"
                    y1="0"
                    x2="12"
                    y2="24"
                    stroke="hsl(var(--primary) / 0.5)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    markerEnd={`url(#arrow-to-child-${child.id})`}
                  />
                </svg>
                <CostNodeCard
                  node={child}
                  expanded={false}
                  hasChildren={!!child.children?.length || (canExpand(child) && !!loadChildren)}
                  onToggle={() => drillDown(child)}
                  isRoot={false}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {currentNode.type === "user" && (
        <div className="flex justify-center">
          <p className="text-xs text-muted-foreground bg-muted/40 rounded-lg px-4 py-2">
            Individual contributor — no further breakdown available
          </p>
        </div>
      )}
    </div>
  );
}
