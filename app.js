// ====================================================================
// CORE DATASETS (Based on your assignment data)
// ====================================================================

const NYC_GRAPH = {
    'W': [['A', 20], ['D', 30]],
    'A': [['W', 20], ['B', 15], ['C', 35]],
    'B': [['A', 15], ['C', 10], ['E', 25]],
    'C': [['A', 35], ['B', 10], ['D', 25]],
    'D': [['W', 30], ['C', 25], ['E', 40]],
    'E': [['B', 25], ['D', 40]]
};
const NYC_NODE_NAMES = {
    'W': 'Warehouse', 'A': 'Lower Man.', 'B': 'Midtown', 
    'C': 'Upper East', 'D': 'LIC, Queens', 'E': 'E. Village'
};

const SOCIAL_NETWORK = {
    'Alice': ['Bob', 'Eve', 'Frank'],
    'Bob': ['Alice', 'Charlie', 'Eve'],
    'Charlie': ['Bob', 'Grace', 'David'],
    'David': ['Charlie', 'Helen'],
    'Eve': ['Alice', 'Bob', 'Frank'],
    'Frank': ['Alice', 'Eve', 'Grace'],
    'Grace': ['Charlie', 'Frank', 'Ivy'],
    'Helen': ['David', 'Ivy'],
    'Ivy': ['Grace', 'Helen'],
    'Kevin': ['Liam', 'Mia'], // Separate Community
    'Liam': ['Kevin', 'Mia'],
    'Mia': ['Kevin', 'Liam']
};

// ====================================================================
// UTILITY FUNCTIONS (Priority Queue for Dijkstra)
// ====================================================================
class PriorityQueue {
    constructor() { this.values = []; }
    enqueue(val, priority) {
        this.values.push({val, priority});
        this.values.sort((a, b) => a.priority - b.priority);
    }
    dequeue() { return this.values.shift(); }
    isEmpty() { return this.values.length === 0; }
}

// ====================================================================
// PROJECT 1: ROUTE OPTIMIZATION (Dijkstra's Algorithm)
// ====================================================================

function findShortestRoute() {
    const startNode = document.getElementById('startNode').value;
    const endNode = document.getElementById('endNode').value;
    const resultDiv = document.getElementById('routeResult');

    const distances = {};
    const predecessors = {};
    const pq = new PriorityQueue();

    // 1. Initialization
    for (let node in NYC_GRAPH) {
        distances[node] = Infinity;
        predecessors[node] = null;
    }
    distances[startNode] = 0;
    pq.enqueue(startNode, 0);

    // 2. Main Loop (Dijkstra's)
    while (!pq.isEmpty()) {
        const { val: currentNode, priority: currentDistance } = pq.dequeue();

        if (currentDistance > distances[currentNode]) continue;
        if (currentNode === endNode) break; 

        for (let [neighbor, weight] of NYC_GRAPH[currentNode]) {
            let newDistance = currentDistance + weight;
            if (newDistance < distances[neighbor]) {
                distances[neighbor] = newDistance;
                predecessors[neighbor] = currentNode;
                pq.enqueue(neighbor, newDistance);
            }
        }
    }

    // 3. Path Reconstruction
    let path = [];
    let current = endNode;
    while (current) {
        path.push(current);
        current = predecessors[current];
    }
    path.reverse();

    if (path[0] !== startNode) {
        resultDiv.innerHTML = `<span style="color:var(--error-color);">Error: Route not found.</span>`;
        drawRouteGraph([], startNode, endNode);
        return;
    }
    
    // 4. Display Result
    const totalTime = distances[endNode];
    const pathNames = path.map(code => NYC_NODE_NAMES[code]);
    resultDiv.innerHTML = `
        <strong>Shortest Path Found!</strong><br>
        Route: ${pathNames.join(' -> ')}<br>
        Time: <span style="color:var(--success-color);">${totalTime} minutes</span>
    `;

    drawRouteGraph(path, startNode, endNode); 
}

// Visualization using D3.js (Force-Directed Graph for a more complex network feel)
function drawRouteGraph(path, start, end) {
    const width = 450;
    const height = 300;
    const svg = d3.select("#routeCanvas")
        .attr("width", width)
        .attr("height", height)
        .html(""); // Clear previous drawing

    // Convert data to D3 format
    const nodes = Object.keys(NYC_GRAPH).map(id => ({ id, name: NYC_NODE_NAMES[id] }));
    const links = [];
    nodes.forEach(source => {
        NYC_GRAPH[source.id].forEach(([targetId, weight]) => {
            // Avoid duplicate links for undirected graph presentation
            if (source.id < targetId) { 
                links.push({ source: source.id, target: targetId, weight });
            }
        });
    });

    const simulation = d3.forceSimulation(nodes)
        .force("link", d3.forceLink(links).id(d => d.id).distance(100))
        .force("charge", d3.forceManyBody().strength(-150))
        .force("center", d3.forceCenter(width / 2, height / 2));

    // 1. Draw Links (Edges)
    const link = svg.append("g")
        .attr("class", "links")
        .selectAll("line")
        .data(links)
        .enter().append("line")
        .attr("stroke-width", d => path.includes(d.source.id) && path.includes(d.target.id) && path.indexOf(d.source.id) === path.indexOf(d.target.id) - 1 ? 4 : 1.5)
        .attr("stroke", d => path.includes(d.source.id) && path.includes(d.target.id) && path.indexOf(d.source.id) === path.indexOf(d.target.id) - 1 ? 'red' : 'gray')
        .attr("opacity", d => path.includes(d.source.id) && path.includes(d.target.id) && path.indexOf(d.source.id) === path.indexOf(d.target.id) - 1 ? 1.0 : 0.6);

    // 2. Draw Weights (Labels on Edges)
    const linkLabels = svg.append("g")
        .attr("class", "link-labels")
        .selectAll("text")
        .data(links)
        .enter().append("text")
        .attr("font-size", "10px")
        .attr("fill", "darkgreen")
        .text(d => d.weight)
        .attr("text-anchor", "middle");

    // 3. Draw Nodes
    const node = svg.append("g")
        .attr("class", "nodes")
        .selectAll("circle")
        .data(nodes)
        .enter().append("circle")
        .attr("r", 15)
        .attr("fill", d => d.id === start ? 'var(--success-color)' : d.id === end ? 'var(--primary-color)' : path.includes(d.id) ? 'yellow' : 'lightblue')
        .call(d3.drag()
            .on("start", dragstarted)
            .on("drag", dragged)
            .on("end", dragended));

    // 4. Draw Node Labels
    const nodeLabels = svg.append("g")
        .attr("class", "node-labels")
        .selectAll("text")
        .data(nodes)
        .enter().append("text")
        .attr("font-size", "10px")
        .attr("dy", ".35em")
        .attr("text-anchor", "middle")
        .text(d => d.id);

    // Tick function to update positions
    simulation.on("tick", () => {
        link
            .attr("x1", d => d.source.x)
            .attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x)
            .attr("y2", d => d.target.y);

        node
            .attr("cx", d => d.x)
            .attr("cy", d => d.y);

        nodeLabels
            .attr("x", d => d.x)
            .attr("y", d => d.y - 20); // Position slightly above the node

        linkLabels
            .attr("x", d => (d.source.x + d.target.x) / 2)
            .attr("y", d => (d.source.y + d.target.y) / 2);
    });

    function dragstarted(event, d) {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
    }
    function dragged(event, d) {
        d.fx = event.x;
        d.fy = event.y;
    }
    function dragended(event, d) {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
    }
}


// ====================================================================
// PROJECT 2: FILE SYSTEM SIMULATION (Tree Structure)
// ====================================================================

class FSNode {
    constructor(name, isDirectory = true, parent = null) {
        this.name = name;
        this.isDirectory = isDirectory;
        this.children = {}; 
        this.parent = parent;
        this.path = this.getFullPath();
    }

    getFullPath() {
        let path = [this.name];
        let current = this.parent;
        while(current) {
            path.push(current.name);
            current = current.parent;
        }
        return "/" + path.reverse().join('/').replace('//', '/');
    }
    
    // Convert to D3 required hierarchical format
    toD3Format() {
        const d3Node = {
            name: this.name,
            isDirectory: this.isDirectory,
            path: this.path,
        };
        const childrenKeys = Object.keys(this.children);
        if (childrenKeys.length > 0) {
            d3Node.children = childrenKeys.map(key => this.children[key].toD3Format());
        }
        return d3Node;
    }
}

let fileSystemRoot = new FSNode("root");
fileSystemRoot.children = {
    "Documents": new FSNode("Documents", true, fileSystemRoot),
    "Pictures": new FSNode("Pictures", true, fileSystemRoot),
    "Code": new FSNode("Code", true, fileSystemRoot),
};
fileSystemRoot.children.Documents.children["resume.pdf"] = new FSNode("resume.pdf", false, fileSystemRoot.children.Documents);
fileSystemRoot.children.Documents.children["budget.xlsx"] = new FSNode("budget.xlsx", false, fileSystemRoot.children.Documents);
fileSystemRoot.children.Pictures.children["photo.jpg"] = new FSNode("photo.jpg", false, fileSystemRoot.children.Pictures);
fileSystemRoot.children.Code.children["ProjectA"] = new FSNode("ProjectA", true, fileSystemRoot.children.Code);
fileSystemRoot.children.Code.children.ProjectA.children["main.py"] = new FSNode("main.py", false, fileSystemRoot.children.Code.children.ProjectA);


function getFSNodeByPath(root, path) {
    const parts = path.split('/').filter(p => p);
    let current = root;
    // Skip 'root' if present
    if (parts[0] === 'root') parts.shift();
    
    for (const part of parts) {
        if (current.children && current.children[part]) {
            current = current.children[part];
        } else {
            return null;
        }
    }
    return current;
}

function searchFileSystem() {
    const query = document.getElementById('searchQuery').value.trim();
    const resultDiv = document.getElementById('fileSystemResult');

    if (!query) {
        resultDiv.innerHTML = "Please enter a search query.";
        return;
    }

    // BFS implementation
    const queue = [fileSystemRoot];
    let foundNode = null;

    while (queue.length > 0) {
        const current = queue.shift();

        if (current.name === query) {
            foundNode = current;
            break;
        }

        if (current.isDirectory) {
            for (let childName in current.children) {
                queue.push(current.children[childName]);
            }
        }
    }

    if (foundNode) {
        resultDiv.innerHTML = `<strong>Search Success (BFS)!</strong><br>Found '${query}' at: ${foundNode.path.replace('//', '/')}`;
        drawFileSystemTree(foundNode.path); 
    } else {
        resultDiv.innerHTML = `<span style="color:var(--error-color);">File or Directory '${query}' not found.</span>`;
        drawFileSystemTree(null); 
    }
}

// BONUS FEATURE: Create a new item (simplified)
function createItem() {
    const fullPath = document.getElementById('newPath').value.trim();
    if (!fullPath || !fullPath.includes('/')) return;

    const parts = fullPath.split('/').filter(p => p);
    const newItemName = parts.pop();
    const parentPath = "/" + parts.join('/');
    const parentNode = getFSNodeByPath(fileSystemRoot, parentPath);
    
    if (parentNode && parentNode.isDirectory) {
        const isDirectory = !newItemName.includes('.');
        parentNode.children[newItemName] = new FSNode(newItemName, isDirectory, parentNode);
        document.getElementById('fileSystemResult').innerHTML = `<strong>Success!</strong> Created ${newItemName} in ${parentNode.path}`;
        drawFileSystemTree(null); 
    } else {
        document.getElementById('fileSystemResult').innerHTML = `<span style="color:var(--error-color);">Error: Parent path not found or is a file.</span>`;
    }
}

// D3.js Visualization (Hierarchical Tree Layout - Non-Crossing)
function drawFileSystemTree(highlightPath) {
    const margin = { top: 30, right: 20, bottom: 20, left: 20 };
    const width = 800 - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    const svg = d3.select("#fileSystemViz")
        .html("") // Clear previous
        .append("svg")
        .attr("width", "100%")
        .attr("height", height + margin.top + margin.bottom)
        .attr("viewBox", `0 0 800 450`)
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const treeData = fileSystemRoot.toD3Format();
    
    // 1. Create the D3 Tree Layout Generator
    const treeLayout = d3.tree().size([width, height]);
    const root = d3.hierarchy(treeData);
    
    // Normalize for fixed-depth (Y-coordinate)
    root.each(d => {
        d.y = d.depth * 80; // Fixed vertical distance
    });
    
    // Apply the layout to the data
    treeLayout(root);

    // 2. Draw Links (Edges)
    svg.selectAll(".link")
        .data(root.links())
        .enter().append("path")
        .attr("class", "link")
        .attr("fill", "none")
        .attr("stroke", "#ccc")
        .attr("stroke-width", 1.5)
        .attr("d", d3.linkVertical()
            .x(d => d.x)
            .y(d => d.y));

    // 3. Draw Nodes
    const node = svg.selectAll(".node")
        .data(root.descendants())
        .enter().append("g")
        .attr("class", d => "node" + (d.children ? " node--internal" : " node--leaf"))
        .attr("transform", d => `translate(${d.x},${d.y})`);

    // Node shape (Circle for File, Square for Directory)
    node.append("rect")
        .filter(d => d.data.isDirectory)
        .attr("width", 50)
        .attr("height", 30)
        .attr("x", -25)
        .attr("y", -15)
        .attr("rx", 5) // Rounded corners
        .attr("fill", d => d.data.path === highlightPath ? 'var(--primary-color)' : 'lightblue')
        .attr("stroke", "gray")
        .attr("stroke-width", 1.5);

    node.append("circle")
        .filter(d => !d.data.isDirectory)
        .attr("r", 15)
        .attr("fill", d => d.data.path === highlightPath ? 'var(--primary-color)' : '#f7e793')
        .attr("stroke", "gray")
        .attr("stroke-width", 1.5);
    
    // Node Labels
    node.append("text")
        .attr("dy", d => d.data.isDirectory ? "5px" : "3px")
        .attr("text-anchor", "middle")
        .attr("font-size", "10px")
        .text(d => d.data.name)
        .clone(true).lower() // Clone and lower for stroke effect
        .attr("stroke", "white")
        .attr("stroke-width", 3);
}


// ====================================================================
// PROJECT 3: SOCIAL NETWORK (Friend Suggestion & Community Detection)
// ====================================================================

function analyzeNetwork() {
    const targetUser = document.getElementById('targetUser').value;
    const resultDiv = document.getElementById('socialResult');
    
    // 1. Friend Suggestion (BFS Logic)
    const directFriends = SOCIAL_NETWORK[targetUser] || [];
    const suggested = new Set();
    
    for (let friend of directFriends) {
        if (SOCIAL_NETWORK[friend]) {
            for (let potential of SOCIAL_NETWORK[friend]) {
                if (potential !== targetUser && !directFriends.includes(potential)) {
                    suggested.add(potential);
                }
            }
        }
    }
    
    // 2. Community Detection (DFS Logic)
    const communities = detectCommunities(SOCIAL_NETWORK);
    const targetCommunity = communities.find(comm => comm.includes(targetUser)) || [];
    
    // 3. Display Result
    resultDiv.innerHTML = `
        <strong>Analysis for ${targetUser}:</strong><br>
        Direct Friends: ${directFriends.join(', ') || 'None'}<br>
        <span style="color:var(--success-color);">Suggested (BFS d=2): ${Array.from(suggested).join(', ') || 'None'}</span><br>
        <span style="color:var(--primary-color);">Community Size (DFS): ${targetCommunity.length} users</span>
    `;

    drawSocialGraph(targetUser, suggested, directFriends, communities);
}

// DFS-based community detection helper 
function detectCommunities(graph) {
    const visited = new Set();
    const communities = [];

    for (let node in graph) {
        if (!visited.has(node)) {
            const community = [];
            const stack = [node];
            visited.add(node);

            while (stack.length > 0) {
                const current = stack.pop();
                community.push(current);

                for (let neighbor of graph[current]) {
                    if (!visited.has(neighbor)) {
                        visited.add(neighbor);
                        stack.push(neighbor);
                    }
                }
            }
            communities.push(community);
        }
    }
    return communities;
}

// D3.js Visualization (Force-Directed Graph)
function drawSocialGraph(targetUser, suggested, directFriends, communities) {
    const width = 450;
    const height = 300;
    const svg = d3.select("#socialNetworkCanvas")
        .attr("width", width)
        .attr("height", height)
        .html(""); // Clear previous drawing

    // Convert data to D3 format
    const nodes = Object.keys(SOCIAL_NETWORK).map(id => ({ id }));
    const links = [];
    nodes.forEach(source => {
        SOCIAL_NETWORK[source.id].forEach(targetId => {
            // Avoid duplicate links for undirected graph
            if (source.id < targetId) { 
                links.push({ source: source.id, target: targetId });
            }
        });
    });

    const simulation = d3.forceSimulation(nodes)
        .force("link", d3.forceLink(links).id(d => d.id).distance(50))
        .force("charge", d3.forceManyBody().strength(-150))
        .force("center", d3.forceCenter(width / 2, height / 2));

    // Color scale for communities
    const communityMap = new Map();
    communities.forEach((comm, index) => comm.forEach(user => communityMap.set(user, index)));
    
    const communityColors = d3.scaleOrdinal(d3.schemeCategory10);

    // 1. Draw Links (Edges)
    const link = svg.append("g")
        .attr("class", "links")
        .selectAll("line")
        .data(links)
        .enter().append("line")
        .attr("stroke-width", 1.5)
        .attr("stroke", d => (d.source.id === targetUser || d.target.id === targetUser) ? 'darkblue' : '#999')
        .attr("opacity", 0.6);

    // 2. Draw Nodes
    const node = svg.append("g")
        .attr("class", "nodes")
        .selectAll("circle")
        .data(nodes)
        .enter().append("circle")
        .attr("r", 10)
        .attr("fill", d => {
            if (d.id === targetUser) return 'coral';
            if (suggested.has(d.id)) return 'lightgreen';
            if (directFriends.includes(d.id)) return 'skyblue';
            return communityColors(communityMap.get(d.id)); // Color by community
        })
        .attr("stroke", "black")
        .attr("stroke-width", 1)
        .call(d3.drag()
            .on("start", dragstarted)
            .on("drag", dragged)
            .on("end", dragended));

    // 3. Draw Node Labels
    const nodeLabels = svg.append("g")
        .attr("class", "node-labels")
        .selectAll("text")
        .data(nodes)
        .enter().append("text")
        .attr("font-size", "8px")
        .attr("dy", "1.5em")
        .attr("text-anchor", "middle")
        .text(d => d.id);


    // Tick function to update positions
    simulation.on("tick", () => {
        link
            .attr("x1", d => d.source.x)
            .attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x)
            .attr("y2", d => d.target.y);

        node
            .attr("cx", d => d.x)
            .attr("cy", d => d.y);
            
        nodeLabels
            .attr("x", d => d.x)
            .attr("y", d => d.y);
    });

    function dragstarted(event, d) {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
    }
    function dragged(event, d) {
        d.fx = event.x;
        d.fy = event.y;
    }
    function dragended(event, d) {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
    }
}


// ====================================================================
// INITIALIZATION ON PAGE LOAD
// ====================================================================

window.onload = function() {
    // Populate Select elements for Project 1 (Route Optimization)
    const routeNodes = Object.keys(NYC_GRAPH);
    const startSelect = document.getElementById('startNode');
    const endSelect = document.getElementById('endNode');
    routeNodes.forEach(node => {
        startSelect.add(new Option(NYC_NODE_NAMES[node], node));
        endSelect.add(new Option(NYC_NODE_NAMES[node], node));
    });
    startSelect.value = 'W';
    endSelect.value = 'E';

    // Populate Select elements for Project 3 (Social Network)
    const userNodes = Object.keys(SOCIAL_NETWORK);
    const targetSelect = document.getElementById('targetUser');
    userNodes.forEach(node => {
        targetSelect.add(new Option(node, node));
    });
    targetSelect.value = 'Alice';
    
    // Initial Visualization Run
    findShortestRoute(); // Q1
    drawFileSystemTree(null); // Q2
    analyzeNetwork(); // Q3
};