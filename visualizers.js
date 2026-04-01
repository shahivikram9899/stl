import { DIJKSTRA_DELAY_MS, SORT_STEP_DELAY_MS, STEP_DELAY_MS } from "./config.js";
import { fetchVisualization } from "./api.js";
import {
    closeNavigation,
    drawGraph,
    getCustomInputValues,
    getAnimationDelay,
    highlightEdge,
    highlightNode,
    renderBars,
    renderBoxes,
    renderEmptyState,
    setActiveAction,
    setButtonsDisabled,
    setStatus,
    updateGraphDistances,
} from "./ui.js";

export function createVisualizers() {
    let runToken = 0;

    function beginRun(actionLabel, statusMessage) {
        runToken += 1;
        closeNavigation();
        setActiveAction(actionLabel);
        setButtonsDisabled(true);
        setStatus(statusMessage);
        return runToken;
    }

    function finishRun(token, statusMessage) {
        if (!isCurrent(token)) {
            return;
        }

        setButtonsDisabled(false);
        setStatus(statusMessage);
    }

    function failRun(token, error) {
        if (!isCurrent(token)) {
            return;
        }

        if (error?.interrupted) {
            setButtonsDisabled(false);
            return;
        }

        setButtonsDisabled(false);
        setStatus(`Unable to load visualization: ${error.message}`);
        renderEmptyState("Visualization unavailable", "The backend did not return usable data. Check that the Flask server is running on port 5000.");
    }

    function resetCanvas() {
        runToken += 1;
        setButtonsDisabled(false);
        setActiveAction("");
        setStatus("Workspace cleared. Choose another visualization.");
        renderEmptyState();
    }

    async function runVector() {
        const token = beginRun("vector", "Loading vector operations...");

        try {
            const customValues = parseSequenceInput();
            const data = customValues.length > 0
                ? { operations: customValues.map((value) => ({ type: "push", value })) }
                : await fetchVisualization("/vector");
            const values = [];

            for (const operation of data.operations ?? []) {
                assertCurrent(token);
                applyListOperation(values, operation);
                renderBoxes(values, (index) => `Index ${index}`);
                await pause(token, STEP_DELAY_MS);
            }

            finishRun(token, "Vector operations complete.");
        } catch (error) {
            failRun(token, error);
        }
    }

    async function runStack() {
        const token = beginRun("stack", "Loading stack operations...");

        try {
            const customValues = parseSequenceInput();
            const data = customValues.length > 0
                ? { operations: customValues.map((value) => ({ type: "push", value })) }
                : await fetchVisualization("/stack");
            const stack = [];

            for (const operation of data.operations ?? []) {
                assertCurrent(token);

                if (operation.type === "push") {
                    stack.push(operation.value);
                }

                if (operation.type === "pop") {
                    stack.pop();
                }

                renderBoxes([...stack].reverse(), (index, length) => index === 0 ? "Top" : `Level ${length - index}`);
                await pause(token, STEP_DELAY_MS);
            }

            finishRun(token, "Stack operations complete.");
        } catch (error) {
            failRun(token, error);
        }
    }

    async function runQueue() {
        const token = beginRun("queue", "Loading queue operations...");

        try {
            const customValues = parseSequenceInput();
            const data = customValues.length > 0
                ? { operations: customValues.map((value) => ({ type: "enqueue", value })) }
                : await fetchVisualization("/queue");
            const queue = [];

            for (const operation of data.operations ?? []) {
                assertCurrent(token);

                if (operation.type === "enqueue") {
                    queue.push(operation.value);
                }

                if (operation.type === "dequeue") {
                    queue.shift();
                }

                renderBoxes(queue, (index, length) => {
                    if (index === 0) {
                        return "Front";
                    }

                    return index === length - 1 ? "Rear" : `Slot ${index}`;
                });
                await pause(token, STEP_DELAY_MS);
            }

            finishRun(token, "Queue operations complete.");
        } catch (error) {
            failRun(token, error);
        }
    }

    async function runSet() {
        const token = beginRun("set", "Loading set operations...");

        try {
            const customValues = parseSequenceInput();
            const data = customValues.length > 0
                ? { operations: customValues.map((value) => ({ type: "add", value })) }
                : await fetchVisualization("/set");
            const values = new Set();

            for (const operation of data.operations ?? []) {
                assertCurrent(token);

                if (operation.type === "add") {
                    values.add(operation.value);
                }

                if (operation.type === "remove") {
                    values.delete(operation.value);
                }

                renderBoxes([...values], () => "Unique");
                await pause(token, STEP_DELAY_MS);
            }

            finishRun(token, "Set operations complete.");
        } catch (error) {
            failRun(token, error);
        }
    }

    async function runSorting() {
        const token = beginRun("sorting", "Loading sorting data...");

        try {
            const customValues = parseSequenceInput();
            const data = customValues.length > 0
                ? { array: customValues }
                : await fetchVisualization("/sorting");
            const values = [...(data.array ?? [])];

            for (let outerIndex = 0; outerIndex < values.length; outerIndex += 1) {
                for (let innerIndex = 0; innerIndex < values.length - outerIndex - 1; innerIndex += 1) {
                    assertCurrent(token);
                    renderBars(values, [innerIndex, innerIndex + 1]);

                    if (values[innerIndex] > values[innerIndex + 1]) {
                        await pause(token, SORT_STEP_DELAY_MS);
                        [values[innerIndex], values[innerIndex + 1]] = [values[innerIndex + 1], values[innerIndex]];
                        renderBars(values, [innerIndex, innerIndex + 1]);
                    }

                    await pause(token, SORT_STEP_DELAY_MS);
                }
            }

            renderBars(values);
            finishRun(token, "Bubble sort complete.");
        } catch (error) {
            failRun(token, error);
        }
    }

    async function runBfs() {
        const token = beginRun("bfs", "Loading graph traversal...");

        try {
            const customGraph = parseGraphInput({ weighted: false });
            const data = customGraph ?? await fetchVisualization("/graph");
            drawGraph(data.nodes, data.edges);

            const adjacency = buildAdjacencyList(data.edges ?? []);
            const visited = new Set();
            const queue = [data.start ?? data.nodes?.[0] ?? 0];

            while (queue.length) {
                assertCurrent(token);
                const node = queue.shift();

                if (visited.has(node)) {
                    continue;
                }

                visited.add(node);
                highlightNode(node, "is-active");
                await pause(token, STEP_DELAY_MS);
                highlightNode(node, "is-visited");

                for (const nextNode of adjacency.get(node) ?? []) {
                    if (!visited.has(nextNode)) {
                        highlightEdge(node, nextNode, "is-active");
                        queue.push(nextNode);
                    }
                }
            }

            finishRun(token, "Breadth first traversal complete.");
        } catch (error) {
            failRun(token, error);
        }
    }

    async function runDfs() {
        const token = beginRun("dfs", "Loading depth first traversal...");

        try {
            const customGraph = parseGraphInput({ weighted: false });
            const data = customGraph ?? await fetchVisualization("/graph");
            drawGraph(data.nodes, data.edges);
            const adjacency = buildAdjacencyList(data.edges ?? []);
            const visited = new Set();

            async function visit(node, parent = null) {
                assertCurrent(token);

                if (visited.has(node)) {
                    return;
                }

                if (parent !== null) {
                    highlightEdge(parent, node, "is-active");
                }

                visited.add(node);
                highlightNode(node, "is-active");
                await pause(token, STEP_DELAY_MS);
                highlightNode(node, "is-visited");

                for (const nextNode of adjacency.get(node) ?? []) {
                    await visit(nextNode, node);
                }
            }

            await visit(data.start ?? data.nodes?.[0] ?? 0);
            finishRun(token, "Depth first traversal complete.");
        } catch (error) {
            failRun(token, error);
        }
    }

    async function runDijkstra() {
        const token = beginRun("dijkstra", "Loading shortest path data...");

        try {
            const customGraph = parseGraphInput({ weighted: true });
            const data = customGraph ?? await fetchVisualization("/dijkstra");
            const nodes = data.nodes ?? [];
            const edges = normalizeEdges(data.edges ?? []);
            const start = data.start ?? nodes[0];
            const target = data.target ?? nodes[nodes.length - 1];
            const distances = Object.fromEntries(nodes.map((node) => [node, Infinity]));
            const previous = Object.fromEntries(nodes.map((node) => [node, null]));
            const visited = new Set();

            distances[start] = 0;
            drawGraph(nodes, edges, distances);

            while (visited.size < nodes.length) {
                assertCurrent(token);
                const current = getNextClosestNode(nodes, distances, visited);

                if (current === null) {
                    break;
                }

                visited.add(current);
                highlightNode(current, "is-active");
                await pause(token, DIJKSTRA_DELAY_MS);

                for (const edge of edges) {
                    const neighbor = getNeighbor(edge, current);

                    if (neighbor === null || visited.has(neighbor)) {
                        continue;
                    }

                    highlightEdge(current, neighbor, "is-active");
                    const candidateDistance = distances[current] + edge.w;

                    if (candidateDistance < distances[neighbor]) {
                        distances[neighbor] = candidateDistance;
                        previous[neighbor] = current;
                        updateGraphDistances(distances);
                    }

                    await pause(token, 260);
                }

                highlightNode(current, "is-visited");
            }

            const path = buildPath(previous, target);
            path.forEach((node) => highlightNode(node, "is-final"));

            for (let index = 1; index < path.length; index += 1) {
                assertCurrent(token);
                highlightEdge(path[index - 1], path[index], "is-final");
                await pause(token, 320);
            }

            finishRun(token, `Shortest path ready. Distance to ${target} is ${distances[target]}.`);
        } catch (error) {
            failRun(token, error);
        }
    }

    return {
        bfs: runBfs,
        clear: resetCanvas,
        dfs: runDfs,
        dijkstra: runDijkstra,
        queue: runQueue,
        set: runSet,
        sorting: runSorting,
        stack: runStack,
        vector: runVector,
    };

    function isCurrent(token) {
        return token === runToken;
    }

    function assertCurrent(token) {
        if (!isCurrent(token)) {
            const interruption = new Error("Visualization interrupted");
            interruption.interrupted = true;
            throw interruption;
        }
    }
}

function parseSequenceInput() {
    const { sequenceText } = getCustomInputValues();

    if (!sequenceText) {
        return [];
    }

    const values = sequenceText
        .split(",")
        .map((value) => Number.parseFloat(value.trim()))
        .filter((value) => !Number.isNaN(value));

    if (values.length === 0) {
        throw new Error("Custom values must be comma-separated numbers");
    }

    return values;
}

function parseGraphInput({ weighted }) {
    const { edgesText, startText, targetText } = getCustomInputValues();

    if (!edgesText) {
        return null;
    }

    const rawEdges = edgesText
        .split(",")
        .map((edge) => edge.trim())
        .filter(Boolean);

    if (rawEdges.length === 0) {
        return null;
    }

    const edges = rawEdges.map((edgeText) => {
        const parts = edgeText.split("-").map((part) => part.trim()).filter(Boolean);

        if (parts.length < 2 || parts.length > 3) {
            throw new Error("Graph edges must look like 0-1 or 0-1-4");
        }

        const [uText, vText, wText] = parts;
        const u = Number.parseInt(uText, 10);
        const v = Number.parseInt(vText, 10);
        const w = wText === undefined ? 1 : Number.parseFloat(wText);

        if ([u, v].some(Number.isNaN) || Number.isNaN(w)) {
            throw new Error("Graph edges must use numeric node ids and weights");
        }

        return weighted ? { u, v, w } : [u, v];
    });

    const nodes = [...new Set(edges.flatMap((edge) => Array.isArray(edge) ? [edge[0], edge[1]] : [edge.u, edge.v]))].sort((left, right) => left - right);
    const start = startText ? Number.parseInt(startText, 10) : nodes[0];
    const target = targetText ? Number.parseInt(targetText, 10) : nodes[nodes.length - 1];

    if (Number.isNaN(start) || Number.isNaN(target)) {
        throw new Error("Start and target nodes must be valid numbers");
    }

    return weighted
        ? { nodes, edges, start, target }
        : { nodes, edges, start };
}

function pause(token, duration) {
    return new Promise((resolve, reject) => {
        window.setTimeout(() => {
            if (token === undefined) {
                reject(new Error("Visualization token missing"));
                return;
            }

            resolve();
        }, getAnimationDelay(duration));
    });
}

function applyListOperation(values, operation) {
    if (operation.type === "push") {
        values.push(operation.value);
    }

    if (operation.type === "insert") {
        values.splice(operation.index, 0, operation.value);
    }

    if (operation.type === "erase") {
        values.splice(operation.index, 1);
    }

    if (operation.type === "pop") {
        values.pop();
    }
}

function buildAdjacencyList(edges) {
    const adjacency = new Map();

    edges.forEach((edge) => {
        const { u, v } = Array.isArray(edge)
            ? { u: edge[0], v: edge[1] }
            : edge;

        if (!adjacency.has(u)) {
            adjacency.set(u, []);
        }

        if (!adjacency.has(v)) {
            adjacency.set(v, []);
        }

        adjacency.get(u).push(v);
        adjacency.get(v).push(u);
    });

    return adjacency;
}

function normalizeEdges(edges) {
    return edges.map((edge) => Array.isArray(edge) ? { u: edge[0], v: edge[1], w: edge[2] ?? 1 } : edge);
}

function getNextClosestNode(nodes, distances, visited) {
    let current = null;
    let bestDistance = Infinity;

    nodes.forEach((node) => {
        if (!visited.has(node) && distances[node] < bestDistance) {
            current = node;
            bestDistance = distances[node];
        }
    });

    return current;
}

function getNeighbor(edge, node) {
    if (edge.u === node) {
        return edge.v;
    }

    if (edge.v === node) {
        return edge.u;
    }

    return null;
}

function buildPath(previous, target) {
    const path = [];
    let current = target;

    while (current !== null && current !== undefined) {
        path.unshift(current);
        current = previous[current];
    }

    return path;
}
