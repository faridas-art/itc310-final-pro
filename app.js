// ====================================================================
// CORE DATASETS (Based on your assignment data)
// ====================================================================

const NYC_GRAPH = {
    'Warehouse (W)': [['A (Lower Manhattan)', 20], ['D (LIC, Queens)', 30]],
    'A (Lower Manhattan)': [['Warehouse (W)', 20], ['B (Midtown)', 15], ['C (UES)', 35]],
    'B (Midtown)': [['A (Lower Manhattan)', 15], ['C (UES)', 10], ['E (E. Village)', 25]],
    'C (UES)': [['A (Lower Manhattan)', 35], ['B (Midtown)', 10], ['D (LIC, Queens)', 25]],
    'D (LIC, Queens)': [['Warehouse (W)', 30], ['C (UES)', 25], ['E (E. Village)', 40]],
    'E (E. Village)': [['B (Midtown)', 25], ['D (LIC, Queens)', 40]]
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
// JavaScript doesn't have a native Priority Queue, so we use a simple array simulation.
class PriorityQueue {
    constructor() {
        this.values = [];
    }
    enqueue(val, priority) {
        this.values.push({val, priority});
        this.sort();
    }
    dequeue() {
        return this.values.shift();
    }
    sort() {
        this.values.sort((a, b) => a.priority - b.priority);
    }
    isEmpty() {
        return this.values.length === 0;
    }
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

    // 2. Main Loop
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
        return;
    }
    
    // 4. Display Result
    const totalTime = distances[endNode];
    resultDiv.innerHTML = `
        <strong>Shortest Path Found!</strong><br>
        Route: ${path.join(' -> ')}<br>
        Time: <span style="color:var(--success-color);">${totalTime} minutes</span>
    `;

    // BONUS: Visualization (Uses Chart.js to draw a simplified graph)
    // NOTE: For complex graph visualization like in Python, D3.js would be better, 
    // but Chart.js can handle a basic network structure.
    drawRouteGraph(path); 
}

// Dummy visualization function for Chart.js
function drawRouteGraph(path) {
    const ctx = document.getElementById('routeCanvas').getContext('2d');
    // ... (In a full professional implementation, this would draw the graph network and highlight the path)
    // For this template, we'll just put a placeholder.
    ctx.clearRect(0, 0, 500, 300); 
    ctx.font = '16px Arial';
    ctx.fillStyle = 'var(--primary-color)';
    ctx.fillText('Route Visualization Placeholder', 50, 150);
}

// ====================================================================
// PROJECT 2: FILE SYSTEM SIMULATION (Tree Structure)
// ====================================================================

// Simple Node class for the JS Tree
class FSNode {
    constructor(name, isDirectory = true, parent = null) {
        this.name = name;
        this.isDirectory = isDirectory;
        this.children = {}; // {name: FSNode}
        this.parent = parent;
    }
}

const fileSystemRoot = new FSNode("root");
// Build a default file system structure
fileSystemRoot.children = {
    "Documents": new FSNode("Documents", true, fileSystemRoot),
    "Pictures": new FSNode("Pictures", true, fileSystemRoot),
    "Code": new FSNode("Code", true, fileSystemRoot),
};
fileSystemRoot.children.Documents.children["resume.pdf"] = new FSNode("resume.pdf", false, fileSystemRoot.children.Documents);
fileSystemRoot.children.Documents.children["budget.xlsx"] = new FSNode("budget.xlsx", false, fileSystemRoot.children.Documents);

// Function to find a node by name using BFS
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
        let path = [foundNode.name];
        let curr = foundNode.parent;
        while(curr) {
            path.push(curr.name);
            curr = curr.parent;
        }
        path.reverse();
        const fullPath = "/" + path.join('/');

        resultDiv.innerHTML = `<strong>Search Success (BFS)!</strong><br>Found '${query}' at: ${fullPath.replace('//', '/')}`;
        // BONUS: Highlight the found node in the visualization
        updateFileSystemViz(foundNode); 
    } else {
        resultDiv.innerHTML = `<span style="color:var(--error-color);">File or Directory '${query}' not found.</span>`;
        updateFileSystemViz(null); 
    }
}

// BONUS FEATURE: Create a new item (simplified)
function createItem() {
    const fullPath = document.getElementById('newPath').value.trim();
    if (!fullPath.includes('/')) return;

    // Simplified logic: finds parent path and adds new item
    const parts = fullPath.split('/').filter(p => p);
    const newItemName = parts.pop();
    const parentPath = "/" + parts.join('/');
    
    // NOTE: A full implementation would require a custom path finder function
    // For this demo, we'll assume creation at the root/Documents for simplicity
    fileSystemRoot.children.Documents.children[newItemName] = new FSNode(newItemName, !newItemName.includes('.'), fileSystemRoot.children.Documents);
    document.getElementById('fileSystemResult').innerHTML = `Created ${newItemName} in /root/Documents (for simplicity)`;
    
    updateFileSystemViz(null); // Redraw the whole tree
}

// Visualization using basic HTML/CSS or D3.js (Placeholder)
function updateFileSystemViz(highlightNode) {
    const vizDiv = document.getElementById('fileSystemViz');
    vizDiv.innerHTML = '<div style="text-align:center; padding:100px;">Hierarchical Tree Visualization Placeholder (Needs D3.js or complex SVG)</div>';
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
    const targetCommunity = communities.find(comm => comm.includes(targetUser));
    
    // 3. Display Result
    resultDiv.innerHTML = `
        <strong>Analysis for ${targetUser}:</strong><br>
        Direct Friends: ${directFriends.join(', ') || 'None'}<br>
        <span style="color:var(--success-color);">Suggested (BFS d=2): ${Array.from(suggested).join(', ') || 'None'}</span><br>
        <span style="color:var(--primary-color);">Community Size (DFS): ${targetCommunity.length} users</span>
    `;

    // BONUS: Visualization (Uses Chart.js to draw a simplified graph)
    drawSocialGraph(targetUser, suggested, directFriends, communities);
}

// DFS-based community detection helper (for app.js)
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

function drawSocialGraph(targetUser, suggested, directFriends, communities) {
    const ctx = document.getElementById('socialNetworkCanvas').getContext('2d');
    // ... (In a full professional implementation, this would draw the graph network, 
    // color the communities, and highlight the suggestions)
    // Placeholder:
    ctx.clearRect(0, 0, 500, 300); 
    ctx.font = '16px Arial';
    ctx.fillStyle = 'var(--primary-color)';
    ctx.fillText('Social Network Visualization Placeholder', 50, 150);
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
        startSelect.add(new Option(node, node));
        endSelect.add(new Option(node, node));
    });
    // Set default route
    startSelect.value = 'Warehouse (W)';
    endSelect.value = 'E (E. Village)';

    // Populate Select elements for Project 3 (Social Network)
    const userNodes = Object.keys(SOCIAL_NETWORK);
    const targetSelect = document.getElementById('targetUser');
    userNodes.forEach(node => {
        targetSelect.add(new Option(node, node));
    });
    // Set default user
    targetSelect.value = 'Alice';
    
    // Initial Visualization Placeholders
    drawRouteGraph([]);
    updateFileSystemViz(null);
    drawSocialGraph('', new Set(), [], []);
};