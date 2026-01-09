const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight - 120;

let nodes = [];
let connections = [];
let selectedNode = null;

document.getElementById("addNode").onclick = () => {
  const text = prompt("Enter node text:");
  if (!text) return;

  nodes.push({
    x: Math.random() * (canvas.width - 100) + 50,
    y: Math.random() * (canvas.height - 100) + 50,
    text
  });
  draw();
};

canvas.addEventListener("click", (e) => {
  const x = e.offsetX;
  const y = e.offsetY;

  for (let node of nodes) {
    if (distance(x, y, node.x, node.y) < 40) {
      if (!selectedNode) {
        selectedNode = node;
      } else {
        connections.push([selectedNode, node]);
        selectedNode = null;
      }
      draw();
      return;
    }
  }
});

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw connections
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2;
  connections.forEach(([a, b]) => {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  });

  // Draw nodes
  nodes.forEach(node => {
    ctx.beginPath();
    ctx.arc(node.x, node.y, 40, 0, Math.PI * 2);
    ctx.fillStyle = "#020617";
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.stroke();

    ctx.fillStyle = "#e5e7eb";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "12px system-ui";
    ctx.fillText(node.text, node.x, node.y);
  });
}

function distance(x1, y1, x2, y2) {
  return Math.hypot(x1 - x2, y1 - y2);
}
