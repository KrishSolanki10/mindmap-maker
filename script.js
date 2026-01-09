/* =====================================================
   IdeaGraph – MindMap / ER Diagram Logic
   Author: Krish Solanki
   Version: 2.0 - Perfected Edition
   ===================================================== */

// ==================== GLOBAL STATE ====================
const canvas = document.getElementById("canvas");
const canvasWrapper = document.querySelector(".canvas-wrapper");
const connectBtn = document.getElementById("connectMode");
const deleteBtn = document.getElementById("deleteMode");
const exportBtn = document.getElementById("exportBtn");
const clearBtn = document.getElementById("clearBtn");
const autoArrangeBtn = document.getElementById("autoArrange");
const zoomInBtn = document.getElementById("zoomIn");
const zoomOutBtn = document.getElementById("zoomOut");

let selectedNode = null;
let connectMode = false;
let deleteMode = false;
let nodeCounter = 3; // Starting from 4 since we have 3 sample nodes
let connections = [];
let currentScale = 1;

// ==================== SVG LAYER FOR CONNECTIONS ====================
const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
svg.setAttribute("width", "100%");
svg.setAttribute("height", "100%");
svg.style.position = "absolute";
svg.style.top = "0";
svg.style.left = "0";
svg.style.pointerEvents = "none";
svg.style.zIndex = "1";
canvas.insertBefore(svg, canvas.firstChild);

// ==================== DRAG STATE ====================
let dragState = {
  active: false,
  node: null,
  startX: 0,
  startY: 0,
  offsetX: 0,
  offsetY: 0
};

// ==================== INITIALIZE EXISTING NODES ====================
function initializeExistingNodes() {
  document.querySelectorAll(".node").forEach(node => {
    enableNodeInteractions(node);
  });
  updateStats();
}

// ==================== NODE DRAGGING ====================
function startDrag(e, node) {
  if (e.target.classList.contains('node-delete')) return;
  if (e.target.classList.contains('node-title') && e.target.isContentEditable) return;
  
  e.preventDefault();
  
  dragState.active = true;
  dragState.node = node;
  
  const rect = node.getBoundingClientRect();
  const canvasRect = canvas.getBoundingClientRect();
  
  dragState.startX = e.clientX;
  dragState.startY = e.clientY;
  dragState.offsetX = rect.left - canvasRect.left - parseInt(node.style.left || 0);
  dragState.offsetY = rect.top - canvasRect.top - parseInt(node.style.top || 0);
  
  node.classList.add('dragging');
}

function onDrag(e) {
  if (!dragState.active || !dragState.node) return;
  
  e.preventDefault();
  
  const canvasRect = canvas.getBoundingClientRect();
  const deltaX = (e.clientX - dragState.startX) / currentScale;
  const deltaY = (e.clientY - dragState.startY) / currentScale;
  
  const currentLeft = parseInt(dragState.node.style.left || 0);
  const currentTop = parseInt(dragState.node.style.top || 0);
  
  dragState.node.style.left = `${currentLeft + deltaX}px`;
  dragState.node.style.top = `${currentTop + deltaY}px`;
  
  dragState.startX = e.clientX;
  dragState.startY = e.clientY;
  
  updateConnections();
}

function endDrag() {
  if (dragState.node) {
    dragState.node.classList.remove('dragging');
  }
  dragState.active = false;
  dragState.node = null;
}

// ==================== NODE SELECTION ====================
function selectNode(node) {
  // Deselect all nodes
  document.querySelectorAll('.node').forEach(n => n.classList.remove('selected'));
  
  // Select clicked node
  node.classList.add('selected');
  selectedNode = node;
  
  // Update inspector
  updateInspector(node);
  
  // Handle connect mode
  if (connectMode) {
    handleConnectionClick(node);
  }
  
  // Handle delete mode
  if (deleteMode) {
    deleteNode(node);
  }
}

// ==================== CONNECTION HANDLING ====================
let pendingConnection = null;

function handleConnectionClick(node) {
  if (!pendingConnection) {
    // First node selected
    pendingConnection = node;
    node.style.outline = "3px solid #38bdf8";
  } else if (pendingConnection !== node) {
    // Second node selected - create connection
    createConnection(pendingConnection, node);
    pendingConnection.style.outline = "";
    pendingConnection = null;
    
    // Exit connect mode after creating connection
    toggleConnectMode(false);
  }
}

function createConnection(nodeA, nodeB) {
  // Check if connection already exists
  const exists = connections.some(conn => 
    (conn.nodeA === nodeA && conn.nodeB === nodeB) ||
    (conn.nodeA === nodeB && conn.nodeB === nodeA)
  );
  
  if (exists) {
    alert("Connection already exists between these nodes!");
    return;
  }
  
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("stroke", "#94a3b8");
        line.setAttribute("stroke-width", "2.5");
        line.setAttribute("stroke-linecap", "round");
        line.setAttribute("stroke-linejoin", "round");
        line.style.cursor = "pointer";
        line.style.pointerEvents = "stroke";
  
  // Add click handler to line for deletion
  line.addEventListener("click", function(e) {
    e.stopPropagation();
    if (deleteMode || confirm("Delete this connection?")) {
      deleteConnection(connection);
    }
  });
  
  // Add hover effect
  line.addEventListener("mouseenter", function() {
    if (!deleteMode) {
      line.classList.add('selected');
    }
  });
  
  line.addEventListener("mouseleave", function() {
    line.classList.remove('selected');
  });
  
  svg.appendChild(line);
  
  const connection = { nodeA, nodeB, line };
  connections.push(connection);
  
  updateConnections();
  updateStats();
}

function deleteConnection(connection) {
  const index = connections.indexOf(connection);
  if (index > -1) {
    svg.removeChild(connection.line);
    connections.splice(index, 1);
    updateStats();
  }
}

function updateConnections() {
  requestAnimationFrame(() => {
    connections.forEach(conn => {
      const rectA = conn.nodeA.getBoundingClientRect();
      const rectB = conn.nodeB.getBoundingClientRect();
      const canvasRect = canvas.getBoundingClientRect();
      
      const x1 = rectA.left + rectA.width / 2 - canvasRect.left;
      const y1 = rectA.top + rectA.height / 2 - canvasRect.top;
      const x2 = rectB.left + rectB.width / 2 - canvasRect.left;
      const y2 = rectB.top + rectB.height / 2 - canvasRect.top;
      
      conn.line.setAttribute("x1", x1);
      conn.line.setAttribute("y1", y1);
      conn.line.setAttribute("x2", x2);
      conn.line.setAttribute("y2", y2);
    });
  });
}
// ==================== NODE CREATION ====================
function createNode(type) {
  nodeCounter++;
  
  const node = document.createElement("div");
  node.className = `node ${type}`;
  node.dataset.id = `node-${nodeCounter}`;
  
  // Center the new node in viewport
  const canvasRect = canvas.getBoundingClientRect();
  const centerX = (canvasRect.width / 2 - 90) / currentScale;
  const centerY = (canvasRect.height / 2 - 50) / currentScale;
  
  // Add some randomness to avoid stacking
  const offsetX = (Math.random() - 0.5) * 100;
  const offsetY = (Math.random() - 0.5) * 100;
  
  node.style.left = `${centerX + offsetX}px`;
  node.style.top = `${centerY + offsetY}px`;
  
  node.innerHTML = `
    <div class="node-header">
      <div class="node-title" contenteditable="true">New ${capitalizeFirstLetter(type)}</div>
      <button class="node-delete" title="Delete Node">×</button>
    </div>
    <div class="node-type">${type.toUpperCase()}</div>
  `;
  
  canvas.appendChild(node);
  enableNodeInteractions(node);
  
  // Auto-select and focus the new node
  selectNode(node);
  const titleElement = node.querySelector('.node-title');
  titleElement.focus();
  document.execCommand('selectAll', false, null);
  
  updateStats();
}

// ==================== NODE DELETION ====================
function deleteNode(node) {
  if (!confirm("Delete this node and all its connections?")) {
    return;
  }
  
  // Remove all connections to this node
  connections = connections.filter(conn => {
    if (conn.nodeA === node || conn.nodeB === node) {
      svg.removeChild(conn.line);
      return false;
    }
    return true;
  });
  
  // Remove the node
  canvas.removeChild(node);
  
  // Clear inspector if this node was selected
  if (selectedNode === node) {
    selectedNode = null;
    clearInspector();
  }
  
  updateStats();
  
  // Exit delete mode
  if (deleteMode) {
    toggleDeleteMode(false);
  }
}

// ==================== ENABLE NODE INTERACTIONS ====================
function enableNodeInteractions(node) {
  // Drag functionality
  node.addEventListener("mousedown", (e) => startDrag(e, node));
  
  // Click for selection
  node.addEventListener("click", (e) => {
    if (!dragState.active) {
      selectNode(node);
    }
  });
  
  // Delete button
  const deleteBtn = node.querySelector('.node-delete');
  if (deleteBtn) {
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteNode(node);
    });
  }
  
  // Title editing
  const titleElement = node.querySelector('.node-title');
  if (titleElement) {
    titleElement.addEventListener("blur", () => {
      if (titleElement.textContent.trim() === "") {
        titleElement.textContent = "Unnamed";
      }
      updateInspectorIfSelected(node);
    });
    
    titleElement.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        titleElement.blur();
      }
    });
  }
}

// ==================== INSPECTOR PANEL ====================
function updateInspector(node) {
  const inspectorContent = document.getElementById("inspectorContent");
  const inspectorForm = document.getElementById("inspectorForm");
  
  inspectorContent.style.display = "none";
  inspectorForm.style.display = "block";
  
  const titleElement = node.querySelector('.node-title');
  const typeElement = node.querySelector('.node-type');
  
  document.getElementById("nodeName").value = titleElement.textContent;
  document.getElementById("nodeType").value = node.classList.contains('entity') ? 'entity' :
                                               node.classList.contains('process') ? 'process' : 'decision';
  document.getElementById("nodeDescription").value = node.dataset.description || "";
  
  // Remove old event listeners by cloning
  const oldForm = inspectorForm;
  const newForm = oldForm.cloneNode(true);
  oldForm.parentNode.replaceChild(newForm, oldForm);
  
  // Add new event listeners
  newForm.querySelector("#nodeName").addEventListener("input", (e) => {
    titleElement.textContent = e.target.value || "Unnamed";
  });
  
  newForm.querySelector("#nodeType").addEventListener("change", (e) => {
    const newType = e.target.value;
    node.className = `node ${newType} selected`;
    typeElement.textContent = newType.toUpperCase();
  });
  
  newForm.querySelector("#nodeDescription").addEventListener("input", (e) => {
    node.dataset.description = e.target.value;
  });
  
  newForm.querySelector("#deleteNodeBtn").addEventListener("click", () => {
    deleteNode(node);
  });
}

function clearInspector() {
  document.getElementById("inspectorContent").style.display = "block";
  document.getElementById("inspectorForm").style.display = "none";
}

function updateInspectorIfSelected(node) {
  if (selectedNode === node) {
    updateInspector(node);
  }
}

// ==================== MODE TOGGLES ====================
function toggleConnectMode(force = null) {
  connectMode = force !== null ? force : !connectMode;
  
  connectBtn.classList.toggle('active', connectMode);
  
  if (connectMode) {
    deleteMode = false;
    deleteBtn.classList.remove('active');
    canvas.style.cursor = "crosshair";
  } else {
    canvas.style.cursor = "default";
    if (pendingConnection) {
      pendingConnection.style.outline = "";
      pendingConnection = null;
    }
  }
}

function toggleDeleteMode(force = null) {
  deleteMode = force !== null ? force : !deleteMode;
  
  deleteBtn.classList.toggle('active', deleteMode);
  
  if (deleteMode) {
    connectMode = false;
    connectBtn.classList.remove('active');
    canvas.style.cursor = "not-allowed";
  } else {
    canvas.style.cursor = "default";
  }
}

// ==================== STATISTICS ====================
function updateStats() {
  document.getElementById("nodeCount").textContent = document.querySelectorAll('.node').length;
  document.getElementById("connectionCount").textContent = connections.length;
}

// ==================== EXPORT FUNCTIONALITY ====================
function exportDiagram() {
  const nodes = Array.from(document.querySelectorAll('.node')).map(node => {
    const titleElement = node.querySelector('.node-title');
    return {
      id: node.dataset.id,
      type: node.classList.contains('entity') ? 'entity' :
            node.classList.contains('process') ? 'process' : 'decision',
      title: titleElement.textContent,
      description: node.dataset.description || "",
      position: {
        left: node.style.left,
        top: node.style.top
      }
    };
  });
  
  const connectionsData = connections.map(conn => ({
    from: conn.nodeA.dataset.id,
    to: conn.nodeB.dataset.id
  }));
  
  const exportData = {
    version: "1.0",
    timestamp: new Date().toISOString(),
    nodes: nodes,
    connections: connectionsData
  };
  
  const dataStr = JSON.stringify(exportData, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ideagraph-${Date.now()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  alert("Diagram exported successfully!");
}

// ==================== CLEAR CANVAS ====================
function clearCanvas() {
  if (!confirm("Are you sure you want to clear the entire canvas? This cannot be undone.")) {
    return;
  }
  
  // Remove all nodes
  document.querySelectorAll('.node').forEach(node => {
    canvas.removeChild(node);
  });
  
  // Remove all connections
  connections.forEach(conn => {
    svg.removeChild(conn.line);
  });
  connections = [];
  
  // Reset state
  selectedNode = null;
  connectMode = false;
  deleteMode = false;
  pendingConnection = null;
  nodeCounter = 0;
  
  connectBtn.classList.remove('active');
  deleteBtn.classList.remove('active');
  
  clearInspector();
  updateStats();
}

// ==================== AUTO ARRANGE ====================
function autoArrange() {
  const nodes = Array.from(document.querySelectorAll('.node'));
  if (nodes.length === 0) return;
  
  const canvasRect = canvas.getBoundingClientRect();
  const cols = Math.ceil(Math.sqrt(nodes.length));
  const spacing = 250;
  const startX = 100;
  const startY = 100;
  
  nodes.forEach((node, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    
    node.style.left = `${startX + col * spacing}px`;
    node.style.top = `${startY + row * spacing}px`;
  });
  
  updateConnections();
}

// ==================== ZOOM FUNCTIONALITY ====================
function zoomIn() {
  currentScale = Math.min(currentScale + 0.1, 2.5);
  applyZoom();
}

function zoomOut() {
  currentScale = Math.max(currentScale - 0.1, 0.3);
  applyZoom();
}

function applyZoom() {
  canvas.style.transform = `scale(${currentScale})`;
  svg.style.transform = `scale(${currentScale})`;
  
  // Adjust line width based on zoom
  connections.forEach(conn => {
    const baseWidth = 2.5;
    const scaledWidth = baseWidth / currentScale;
    conn.line.setAttribute("stroke-width", Math.max(scaledWidth, 1.5));
  });
  
  requestAnimationFrame(() => {
    updateConnections();
  });
}

// ==================== UTILITY FUNCTIONS ====================
function capitalizeFirstLetter(string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
}

// ==================== EVENT LISTENERS ====================

// Global mouse events for dragging
document.addEventListener("mousemove", onDrag);
document.addEventListener("mouseup", endDrag);

// Tool button events
document.querySelectorAll(".tool-btn[data-type]").forEach(btn => {
  btn.addEventListener("click", () => {
    const type = btn.dataset.type;
    if (type) {
      createNode(type);
    }
  });
});

// Mode toggles
connectBtn.addEventListener("click", () => toggleConnectMode());
deleteBtn.addEventListener("click", () => toggleDeleteMode());

// Header actions
exportBtn.addEventListener("click", exportDiagram);
clearBtn.addEventListener("click", clearCanvas);

// Utilities
autoArrangeBtn.addEventListener("click", autoArrange);
zoomInBtn.addEventListener("click", zoomIn);
zoomOutBtn.addEventListener("click", zoomOut);

// Canvas click to deselect
canvas.addEventListener("click", (e) => {
  if (e.target === canvas) {
    document.querySelectorAll('.node').forEach(n => n.classList.remove('selected'));
    selectedNode = null;
    clearInspector();
  }
});

// Handle window resize
window.addEventListener("resize", () => {
  updateConnections();
});

// Prevent text selection while dragging
document.addEventListener("selectstart", (e) => {
  if (dragState.active) {
    e.preventDefault();
  }
});

// ==================== INITIALIZATION ====================
initializeExistingNodes();

console.log("🎨 IdeaGraph initialized successfully!");
console.log("📊 Nodes:", document.querySelectorAll('.node').length);
console.log("🔗 Connections:", connections.length);