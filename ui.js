const visualizer = document.getElementById("visualizer");
const statusText = document.getElementById("statusText");
const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const speedToggle = document.getElementById("speedToggle");
const themeToggle = document.getElementById("themeToggle");
const clearButton = document.getElementById("clearButton");
const inputHelpText = document.getElementById("inputHelpText");
const randomGenerateButton = document.getElementById("randomGenerateButton");
const sequenceInput = document.getElementById("sequenceInput");
const edgesInput = document.getElementById("edgesInput");
const startNodeInput = document.getElementById("startNodeInput");
const targetNodeInput = document.getElementById("targetNodeInput");
const navButtons = [...document.querySelectorAll(".nav-button")];
const animationSpeeds = ["slow", "normal", "fast"];
const speedLabels = {
    slow: "Slow",
    normal: "Normal",
    fast: "Fast",
};
const actionHelpText = {
    vector: "Values are animated as push operations when provided. Leave blank to use backend sample vector operations.",
    stack: "Values are pushed onto the stack in the order you enter them.",
    queue: "Values are enqueued in the order you enter them.",
    set: "Values are added as unique set entries. Duplicates are allowed in input and will be ignored visually.",
    sorting: "Values are used as the array for bubble sort.",
    bfs: "Enter graph edges and an optional start node. Example edges: 0-1, 0-2, 1-3",
    dfs: "Enter graph edges and an optional start node. Example edges: 0-1, 0-2, 1-3",
    dijkstra: "Use weighted edges like 0-1-4, 0-2-1 with optional start and target nodes.",
};
let currentAction = "vector";

export const elements = {
    clearButton,
    edgesInput,
    inputHelpText,
    menuToggle,
    navButtons,
    randomGenerateButton,
    sidebar,
    sequenceInput,
    speedToggle,
    startNodeInput,
    statusText,
    targetNodeInput,
    themeToggle,
    visualizer,
};

const edgeId = (u, v) => `edge-${Math.min(u, v)}-${Math.max(u, v)}`;

export function initializeUI() {
    const savedTheme = localStorage.getItem("stl-theme");
    const isLight = savedTheme === "light";
    const savedSpeed = localStorage.getItem("stl-speed");

    document.body.classList.toggle("theme-light", isLight);
    themeToggle.setAttribute("aria-pressed", String(isLight));
    setSpeedButtonLabel(animationSpeeds.includes(savedSpeed) ? savedSpeed : "normal");
    setActiveAction(currentAction);

    renderEmptyState();
}

export function setStatus(message) {
    statusText.textContent = message;
}

export function renderEmptyState(title = "Choose a visualization", description = "Run a data structure or algorithm from the left panel to animate state changes here.") {
    const wrapper = document.createElement("div");
    wrapper.className = "empty-state";

    const heading = document.createElement("h4");
    heading.textContent = title;

    const body = document.createElement("p");
    body.textContent = description;

    wrapper.append(heading, body);
    visualizer.replaceChildren(wrapper);
}

export function setButtonsDisabled(isDisabled) {
    navButtons.forEach((button) => {
        button.disabled = isDisabled;
    });
}

export function setActiveAction(action) {
    currentAction = action || currentAction;

    navButtons.forEach((button) => {
        button.classList.toggle("is-active", button.dataset.action === currentAction);
    });

    inputHelpText.textContent = actionHelpText[currentAction] ?? "Enter custom values to override the sample data for your next run.";
}

export function toggleTheme() {
    const nextIsLight = !document.body.classList.contains("theme-light");
    document.body.classList.toggle("theme-light", nextIsLight);
    themeToggle.setAttribute("aria-pressed", String(nextIsLight));
    localStorage.setItem("stl-theme", nextIsLight ? "light" : "dark");
}

export function toggleNavigation() {
    const isOpen = document.body.classList.toggle("nav-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
}

export function cycleAnimationSpeed() {
    const currentSpeed = localStorage.getItem("stl-speed") || "normal";
    const currentIndex = animationSpeeds.indexOf(currentSpeed);
    const nextSpeed = animationSpeeds[(currentIndex + 1) % animationSpeeds.length];

    setSpeedButtonLabel(nextSpeed);
    localStorage.setItem("stl-speed", nextSpeed);
}

export function getAnimationDelay(duration) {
    const speed = localStorage.getItem("stl-speed") || "normal";
    const multipliers = {
        slow: 1.9,
        normal: 1,
        fast: 0.55,
    };

    return Math.max(60, Math.round(duration * (multipliers[speed] ?? 1)));
}

export function closeNavigation() {
    document.body.classList.remove("nav-open");
    menuToggle.setAttribute("aria-expanded", "false");
}

export function getCustomInputValues() {
    return {
        edgesText: edgesInput.value.trim(),
        sequenceText: sequenceInput.value.trim(),
        startText: startNodeInput.value.trim(),
        targetText: targetNodeInput.value.trim(),
    };
}

export function generateRandomInput() {
    const action = currentAction;

    if (["vector", "stack", "queue", "set", "sorting"].includes(action)) {
        sequenceInput.value = generateRandomSequence().join(", ");
        return;
    }

    if (["bfs", "dfs"].includes(action)) {
        const graph = generateRandomGraph(false);
        edgesInput.value = graph.edges.map(([u, v]) => `${u}-${v}`).join(", ");
        startNodeInput.value = String(graph.start);
        targetNodeInput.value = "";
        return;
    }

    if (action === "dijkstra") {
        const graph = generateRandomGraph(true);
        edgesInput.value = graph.edges.map((edge) => `${edge.u}-${edge.v}-${edge.w}`).join(", ");
        startNodeInput.value = String(graph.start);
        targetNodeInput.value = String(graph.target);
    }
}

export function renderBoxes(values, labelFormatter) {
    const grid = document.createElement("div");
    grid.className = "box-grid";

    values.forEach((value, index) => {
        const box = document.createElement("article");
        box.className = "value-box";

        const label = document.createElement("span");
        label.className = "value-box__label";
        label.textContent = labelFormatter(index, values.length);

        const content = document.createElement("span");
        content.className = "value-box__value";
        content.textContent = value;

        box.append(label, content);
        grid.appendChild(box);
    });

    visualizer.replaceChildren(grid);
}

export function renderBars(values, activeIndices = []) {
    const activeIndexSet = new Set(activeIndices);
    const chart = document.createElement("div");
    chart.className = "bar-chart";
    chart.setAttribute("role", "img");
    chart.setAttribute("aria-label", `Array values: ${values.join(", ")}`);

    const maxValue = Math.max(...values, 1);

    values.forEach((value, index) => {
        const item = document.createElement("div");
        item.className = "bar-chart__item";

        const bar = document.createElement("div");
        bar.className = "bar-chart__bar";
        if (activeIndexSet.has(index)) {
            bar.classList.add("is-active");
        }

        bar.style.height = `${Math.max((value / maxValue) * 280, 24)}px`;
        bar.setAttribute("aria-hidden", "true");

        const label = document.createElement("span");
        label.className = "bar-chart__value";
        label.textContent = value;

        item.append(bar, label);
        chart.appendChild(item);
    });

    visualizer.replaceChildren(chart);
}

export function drawGraph(nodes, edges, distances = {}) {
    const board = document.createElement("div");
    board.className = "graph-board";

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `Graph with ${nodes.length} nodes`);
    svg.innerHTML = `
        <defs>
            <linearGradient id="graph-node-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#38bdf8"></stop>
                <stop offset="100%" stop-color="#0ea5e9"></stop>
            </linearGradient>
        </defs>
    `;

    const positions = getCircularPositions(nodes);

    edges.forEach((edge) => {
        const { u, v, w } = normalizeEdge(edge);
        const from = positions.get(u);
        const to = positions.get(v);

        if (!from || !to) {
            return;
        }

        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", from.x);
        line.setAttribute("y1", from.y);
        line.setAttribute("x2", to.x);
        line.setAttribute("y2", to.y);
        line.setAttribute("class", "graph-board__edge");
        line.dataset.edgeId = edgeId(u, v);

        svg.appendChild(line);

        if (w !== undefined) {
            const weight = document.createElementNS("http://www.w3.org/2000/svg", "text");
            weight.setAttribute("x", String((from.x + to.x) / 2));
            weight.setAttribute("y", String((from.y + to.y) / 2));
            weight.setAttribute("class", "graph-board__weight");
            weight.textContent = String(w);
            svg.appendChild(weight);
        }
    });

    nodes.forEach((nodeValue) => {
        const position = positions.get(nodeValue);
        const node = document.createElementNS("http://www.w3.org/2000/svg", "g");
        node.setAttribute("class", "graph-node");
        node.dataset.nodeId = String(nodeValue);
        node.setAttribute("transform", `translate(${position.x} ${position.y})`);

        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("r", "6.6");

        const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
        label.textContent = String(nodeValue);
        label.setAttribute("y", distances[nodeValue] === undefined ? "0.6" : "-1.3");

        node.appendChild(circle);
        node.appendChild(label);

        if (distances[nodeValue] !== undefined) {
            const distanceText = document.createElementNS("http://www.w3.org/2000/svg", "text");
            distanceText.classList.add("graph-node__distance");
            distanceText.dataset.role = "distance";
            distanceText.setAttribute("y", "3.7");
            distanceText.textContent = formatDistance(distances[nodeValue]);
            node.appendChild(distanceText);
        }

        svg.appendChild(node);
    });

    board.append(svg);
    visualizer.replaceChildren(board);
}

export function highlightNode(nodeId, stateClass) {
    const node = visualizer.querySelector(`[data-node-id="${nodeId}"]`);

    if (!node) {
        return;
    }

    node.classList.remove("is-active", "is-visited", "is-final");
    node.classList.add(stateClass);
}

export function highlightEdge(u, v, stateClass) {
    const edge = visualizer.querySelector(`[data-edge-id="${edgeId(u, v)}"]`);

    if (!edge) {
        return;
    }

    edge.classList.remove("is-active", "is-final");
    edge.classList.add(stateClass);
}

export function updateGraphDistances(distances) {
    Object.entries(distances).forEach(([nodeId, distance]) => {
        const distanceLabel = visualizer.querySelector(`[data-node-id="${nodeId}"] [data-role="distance"]`);

        if (distanceLabel) {
            distanceLabel.textContent = formatDistance(distance);
        }
    });
}

function normalizeEdge(edge) {
    if (Array.isArray(edge)) {
        return { u: edge[0], v: edge[1], w: edge[2] };
    }

    return edge;
}

function getCircularPositions(nodes) {
    const positions = new Map();
    const radius = nodes.length <= 4 ? 22 : 31;
    const centerX = 50;
    const centerY = 50;

    nodes.forEach((nodeValue, index) => {
        const angle = (-Math.PI / 2) + ((Math.PI * 2) / nodes.length) * index;
        positions.set(nodeValue, {
            x: centerX + radius * Math.cos(angle),
            y: centerY + radius * Math.sin(angle),
        });
    });

    return positions;
}

function setSpeedButtonLabel(speed) {
    speedToggle.textContent = `Speed: ${speedLabels[speed] ?? speedLabels.normal}`;
}

function formatDistance(distance) {
    return distance === Infinity ? "inf" : String(distance);
}

function generateRandomSequence() {
    const length = randomInt(5, 8);
    return Array.from({ length }, () => randomInt(4, 40));
}

function generateRandomGraph(weighted) {
    const nodeCount = randomInt(5, 7);
    const nodes = Array.from({ length: nodeCount }, (_, index) => index);
    const edges = [];

    for (let index = 1; index < nodeCount; index += 1) {
        const parent = randomInt(0, index - 1);
        edges.push(weighted ? { u: parent, v: index, w: randomInt(1, 9) } : [parent, index]);
    }

    const extraEdges = randomInt(1, Math.max(1, nodeCount - 2));
    let added = 0;

    while (added < extraEdges) {
        const u = randomInt(0, nodeCount - 1);
        const v = randomInt(0, nodeCount - 1);

        if (u === v || hasEdge(edges, u, v)) {
            continue;
        }

        edges.push(weighted ? { u, v, w: randomInt(1, 9) } : [u, v]);
        added += 1;
    }

    return {
        edges,
        nodes,
        start: 0,
        target: nodeCount - 1,
    };
}

function hasEdge(edges, u, v) {
    return edges.some((edge) => {
        const from = Array.isArray(edge) ? edge[0] : edge.u;
        const to = Array.isArray(edge) ? edge[1] : edge.v;
        return (from === u && to === v) || (from === v && to === u);
    });
}

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}
