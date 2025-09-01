/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  useState,
  type JSXElementConstructor,
  type ReactElement,
  type ReactNode,
  type ReactPortal,
} from "react";
import { ChevronDown, ChevronRight, AlertCircle } from "lucide-react";

const App = () => {
  const [json1, setJson1] = useState("");
  const [title1, setTitle1] = useState("");
  const [json2, setJson2] = useState("");
  const [title2, setTitle2] = useState("");
  const [comparison, setComparison] = useState<{
    json1: any;
    json2: any;
    differences: {
      missing: Set<string>;
      extra: Set<string>;
      different: Set<string>;
    };
  }>();
  const [error, setError] = useState("");
  const [collapsedPaths1, setCollapsedPaths1] = useState(new Set());
  const [collapsedPaths2, setCollapsedPaths2] = useState(new Set());

  const toggleCollapse = (path: unknown, side: number) => {
    if (side === 1) {
      const newCollapsed = new Set(collapsedPaths1);
      if (newCollapsed.has(path)) {
        newCollapsed.delete(path);
      } else {
        newCollapsed.add(path);
      }
      setCollapsedPaths1(newCollapsed);
    } else {
      const newCollapsed = new Set(collapsedPaths2);
      if (newCollapsed.has(path)) {
        newCollapsed.delete(path);
      } else {
        newCollapsed.add(path);
      }
      setCollapsedPaths2(newCollapsed);
    }
  };

  const compareJsons = () => {
    try {
      setError("");
      const parsed1 = JSON.parse(json1);
      const parsed2 = JSON.parse(json2);

      const differences = findDifferences(parsed1, parsed2);
      setComparison({
        json1: parsed1,
        json2: parsed2,
        differences,
      });
      setCollapsedPaths1(new Set());
      setCollapsedPaths2(new Set());
    } catch (err) {
      setError("Invalid JSON format. Please check your input.");
      console.error(err);
    }
  };

  const findDifferences = (
    obj1: any,
    obj2: any
  ): {
    missing: Set<string>;
    extra: Set<string>;
    different: Set<string>;
  } => {
    const differences = {
      missing: new Set<string>(), // keys in obj1 but not in obj2
      extra: new Set<string>(), // keys in obj2 but not in obj1
      different: new Set<string>(), // keys with different values
    };

    const traverse = (
      o1: { [x: string]: any } | null,
      o2: { [x: string]: any } | null,
      currentPath: string
    ) => {
      if (
        o1 === null ||
        o2 === null ||
        typeof o1 !== "object" ||
        typeof o2 !== "object"
      ) {
        if (JSON.stringify(o1) !== JSON.stringify(o2)) {
          differences.different.add(currentPath);
        }
        return;
      }

      const keys1 = Object.keys(o1);
      const keys2 = Object.keys(o2);

      // Find missing keys (in obj1 but not obj2)
      keys1.forEach((key) => {
        const keyPath = currentPath ? `${currentPath}.${key}` : key;
        if (!(key in o2)) {
          differences.missing.add(keyPath);
        } else {
          traverse(o1[key], o2[key], keyPath);
        }
      });

      // Find extra keys (in obj2 but not obj1)
      keys2.forEach((key) => {
        const keyPath = currentPath ? `${currentPath}.${key}` : key;
        if (!(key in o1)) {
          differences.extra.add(keyPath);
        }
      });
    };

    traverse(obj1, obj2, "");
    return differences;
  };

  const getHighlightClass = (path: string, side: number) => {
    if (!comparison) return "";

    const { missing, extra, different } = comparison.differences;

    if (side === 1) {
      // Left side: highlight missing keys (red) and different values (yellow)
      if (missing.has(path)) return "bg-red-100 text-red-800";
      if (different.has(path)) return "bg-yellow-100 text-yellow-800";
    } else {
      // Right side: highlight extra keys (red) and different values (yellow)
      if (extra.has(path)) return "bg-red-100 text-red-800";
      if (different.has(path)) return "bg-yellow-100 text-yellow-800";
    }

    return "";
  };

  const renderJsonValue = (
    value:
      | string
      | number
      | bigint
      | boolean
      | ReactElement<unknown, string | JSXElementConstructor<any>>
      | Iterable<ReactNode>
      | Promise<
          | string
          | number
          | bigint
          | boolean
          | ReactPortal
          | ReactElement<unknown, string | JSXElementConstructor<any>>
          | Iterable<ReactNode>
          | null
          | undefined
        >
      | null
      | undefined,
    path: string,
    side: any
  ) => {
    const highlightClass = getHighlightClass(path, side);

    if (value === null) {
      return (
        <span
          className={`text-gray-500 ${highlightClass} px-1 rounded`}
        >
          null
        </span>
      );
    }

    if (typeof value === "string") {
      return (
        <span
          className={`text-green-600 ${highlightClass} px-1 rounded`}
        >
          "{value}"
        </span>
      );
    }

    if (typeof value === "number") {
      return (
        <span
          className={`text-blue-600 ${highlightClass} px-1 rounded`}
        >
          {value}
        </span>
      );
    }

    if (typeof value === "boolean") {
      return (
        <span
          className={`text-purple-600 ${highlightClass} px-1 rounded`}
        >
          {value.toString()}
        </span>
      );
    }

    return (
      <span className={highlightClass}>{JSON.stringify(value)}</span>
    );
  };

  const renderJson = (
    obj: { [x: string]: any } | null,
    side: number,
    path = ""
  ) => {
    if (obj === null || typeof obj !== "object") {
      return renderJsonValue(obj, path, side);
    }

    const isArray = Array.isArray(obj);
    const keys = Object.keys(obj);
    const collapsedPaths =
      side === 1 ? collapsedPaths1 : collapsedPaths2;
    const isCollapsed = collapsedPaths.has(path);

    if (keys.length === 0) {
      return (
        <span className="text-gray-500">{isArray ? "[]" : "{}"}</span>
      );
    }

    const openBrace = isArray ? "[" : "{";
    const closeBrace = isArray ? "]" : "}";

    return (
      <div className="inline">
        <span
          className="cursor-pointer hover:bg-gray-100 px-1 rounded inline-flex items-center"
          onClick={() => toggleCollapse(path, side)}
        >
          {isCollapsed ? (
            <ChevronRight size={12} />
          ) : (
            <ChevronDown size={12} />
          )}
          <span className="text-gray-600 ml-1">{openBrace}</span>
        </span>

        {isCollapsed ? (
          <span className="text-gray-400 ml-2">
            ... {keys.length} items {closeBrace}
          </span>
        ) : (
          <div className="ml-4">
            {keys.map((key, index) => {
              const keyPath = path ? `${path}.${key}` : key;
              const value = obj[key];
              const isLastItem = index === keys.length - 1;
              const keyHighlight = getHighlightClass(keyPath, side);

              return (
                <div key={key} className="flex">
                  <div className="flex-1">
                    {!isArray && (
                      <>
                        <span
                          className={`text-blue-800 font-medium ${keyHighlight} px-1 rounded`}
                        >
                          "{key}"
                        </span>
                        <span className="text-gray-600">: </span>
                      </>
                    )}
                    {renderJson(value, side, keyPath)}
                    {!isLastItem && (
                      <span className="text-gray-600">,</span>
                    )}
                  </div>
                </div>
              );
            })}
            <span className="text-gray-600">{closeBrace}</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto p-6 bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-bold text-center mb-8 text-gray-800">
        JSON Compare Tool
      </h1>

      {/* Input Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <input
            type="text"
            placeholder="Enter title for first JSON"
            value={title1}
            onChange={(e) => setTitle1(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md mb-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <textarea
            placeholder="Enter first JSON..."
            value={json1}
            onChange={(e) => setJson1(e.target.value)}
            className="w-full h-48 p-3 border border-gray-300 rounded-md font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <input
            type="text"
            placeholder="Enter title for second JSON"
            value={title2}
            onChange={(e) => setTitle2(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md mb-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <textarea
            placeholder="Enter second JSON..."
            value={json2}
            onChange={(e) => setJson2(e.target.value)}
            className="w-full h-48 p-3 border border-gray-300 rounded-md font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        </div>
      </div>

      {/* Compare Button */}
      <div className="text-center mb-6">
        <button
          onClick={compareJsons}
          disabled={!json1.trim() || !json2.trim()}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-8 py-3 rounded-lg font-semibold transition-colors duration-200"
        >
          Compare JSONs
        </button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-md mb-6 flex items-center">
          <AlertCircle size={20} className="mr-2" />
          {error}
        </div>
      )}

      {/* Legend */}
      {comparison && (
        <div className="bg-white p-4 rounded-lg shadow-md mb-6">
          <h3 className="font-semibold mb-2">Legend:</h3>
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center">
              <div className="w-4 h-4 bg-red-100 border border-red-300 rounded mr-2"></div>
              <span>Missing/Extra keys (red)</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-yellow-100 border border-yellow-300 rounded mr-2"></div>
              <span>Different values (yellow)</span>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison */}
      {comparison && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="grid grid-cols-2 gap-0">
            {/* Left Side - JSON 1 */}
            <div className="p-6 border-r border-gray-200">
              <h2 className="text-xl font-semibold mb-4 text-gray-800">
                {title1 || "First JSON"}
              </h2>
              <div className="font-mono text-sm overflow-auto max-h-96 bg-gray-50 p-4 rounded border">
                {renderJson(comparison.json1, 1)}
              </div>
            </div>

            {/* Right Side - JSON 2 */}
            <div className="p-6">
              <h2 className="text-xl font-semibold mb-4 text-gray-800">
                {title2 || "Second JSON"}
              </h2>
              <div className="font-mono text-sm overflow-auto max-h-96 bg-gray-50 p-4 rounded border">
                {renderJson(comparison.json2, 2)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Differences Summary */}
      {comparison && (
        <div className="mt-6 bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold mb-4">
            Differences Summary
          </h3>

          {comparison.differences.missing.size > 0 && (
            <div className="mb-4">
              <h4 className="font-medium text-red-700 mb-2">
                Missing in Second JSON:
              </h4>
              <div className="bg-red-50 p-3 rounded">
                {Array.from(comparison.differences.missing).map(
                  (path) => (
                    <div
                      key={path}
                      className="text-sm text-red-800 font-mono"
                    >
                      {path}
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {comparison.differences.extra.size > 0 && (
            <div className="mb-4">
              <h4 className="font-medium text-red-700 mb-2">
                Extra in Second JSON:
              </h4>
              <div className="bg-red-50 p-3 rounded">
                {Array.from(comparison.differences.extra).map(
                  (path) => (
                    <div
                      key={path}
                      className="text-sm text-red-800 font-mono"
                    >
                      {path}
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {comparison.differences.different.size > 0 && (
            <div className="mb-4">
              <h4 className="font-medium text-yellow-700 mb-2">
                Different Values:
              </h4>
              <div className="bg-yellow-50 p-3 rounded">
                {Array.from(comparison.differences.different).map(
                  (path) => (
                    <div
                      key={path}
                      className="text-sm text-yellow-800 font-mono"
                    >
                      {path}
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {comparison.differences.missing.size === 0 &&
            comparison.differences.extra.size === 0 &&
            comparison.differences.different.size === 0 && (
              <div className="text-green-700 bg-green-50 p-3 rounded">
                ✅ JSONs are identical!
              </div>
            )}
        </div>
      )}
    </div>
  );
};

export default App;
