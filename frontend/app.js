// Configurações de API
const API_URL = "http://localhost:8000";

// Estado global
let state = {
    H: 4.0,
    beta: 0,
    phi: 30,
    gamma: 18,
    hw: 0,
    gamma_w: 9.81,
    q: 0,
    result: null
};

// Three.js
let scene, camera, renderer, controls;
let wallMesh, pressureMesh, waterMesh, forceMesh, soilMesh, waterLevelMesh;
let canvas3D;

function initThreeJS() {
    canvas3D = document.getElementById("canvas");

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xecf0f1);
    scene.fog = new THREE.Fog(0xecf0f1, 30, 60);

    camera = new THREE.PerspectiveCamera(75, canvas3D.clientWidth / canvas3D.clientHeight, 0.1, 1000);
    camera.position.set(10, 6, 10);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(canvas3D.clientWidth, canvas3D.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowShadowMap;
    renderer.shadowMap.autoUpdate = true;
    canvas3D.appendChild(renderer.domElement);

    // Lighting - melhorado
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.9);
    directionalLight.position.set(15, 20, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 4096;
    directionalLight.shadow.mapSize.height = 4096;
    directionalLight.shadow.camera.far = 80;
    directionalLight.shadow.camera.left = -30;
    directionalLight.shadow.camera.right = 30;
    directionalLight.shadow.camera.top = 30;
    directionalLight.shadow.camera.bottom = -30;
    directionalLight.shadow.bias = -0.0005;
    scene.add(directionalLight);

    // Luz adicional de fill
    const fillLight = new THREE.DirectionalLight(0xb0d0ff, 0.3);
    fillLight.position.set(-10, 8, -8);
    scene.add(fillLight);

    // Grid helper melhorado
    const gridHelper = new THREE.GridHelper(30, 30, 0xbdc3c7, 0xecf0f1);
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);

    // Plano base com sombra
    const groundGeometry = new THREE.PlaneGeometry(60, 60);
    const groundMaterial = new THREE.MeshStandardMaterial({
        color: 0xe8dcc8,
        metalness: 0.1,
        roughness: 0.8
    });
    const groundMesh = new THREE.Mesh(groundGeometry, groundMaterial);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Soil representation (terrapleno)
    const soilGeometry = new THREE.BoxGeometry(4, 0.5, 4);
    const soilMaterial = new THREE.MeshStandardMaterial({
        color: 0x8b7355,
        metalness: 0.0,
        roughness: 0.9
    });
    soilMesh = new THREE.Mesh(soilGeometry, soilMaterial);
    soilMesh.position.set(2.5, 0.25, 0);
    soilMesh.receiveShadow = true;
    scene.add(soilMesh);

    // Axes helper (mais discreto)
    const axesHelper = new THREE.AxesHelper(4);
    scene.add(axesHelper);

    // Controle de câmera
    setupCameraControls();

    // Handle window resize
    window.addEventListener("resize", () => {
        const width = canvas3D.clientWidth;
        const height = canvas3D.clientHeight;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
    });

    animate();
}

function setupCameraControls() {
    // Controle de câmera com mouse
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let rotation = { x: 0, y: 0 };

    renderer.domElement.addEventListener("mousedown", (e) => {
        isDragging = true;
        previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    renderer.domElement.addEventListener("mousemove", (e) => {
        if (isDragging) {
            const deltaX = e.clientX - previousMousePosition.x;
            const deltaY = e.clientY - previousMousePosition.y;

            rotation.y += deltaX * 0.005;
            rotation.x += deltaY * 0.005;

            rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rotation.x));

            const radius = camera.position.length();
            camera.position.x = radius * Math.sin(rotation.y) * Math.cos(rotation.x);
            camera.position.y = radius * Math.sin(rotation.x);
            camera.position.z = radius * Math.cos(rotation.y) * Math.cos(rotation.x);
            camera.lookAt(0, 2, 0);

            previousMousePosition = { x: e.clientX, y: e.clientY };
        }
    });

    renderer.domElement.addEventListener("mouseup", () => {
        isDragging = false;
    });

    // Zoom com scroll
    renderer.domElement.addEventListener("wheel", (e) => {
        e.preventDefault();
        const zoomSpeed = 0.1;
        const currentDistance = camera.position.length();
        const newDistance = Math.max(5, Math.min(40, currentDistance + e.deltaY * zoomSpeed));
        const direction = camera.position.normalize();
        camera.position.copy(direction.multiplyScalar(newDistance));
    });
}

function drawWall(H) {
    // Remove old wall if exists
    if (wallMesh) scene.remove(wallMesh);

    const wallWidth = 0.5;
    const wallDepth = 2.5;

    // Muro principal
    const wallGeometry = new THREE.BoxGeometry(wallWidth, H, wallDepth);
    const wallMaterial = new THREE.MeshStandardMaterial({
        color: 0x7d6b5e,
        metalness: 0.15,
        roughness: 0.85,
        map: null
    });
    wallMesh = new THREE.Mesh(wallGeometry, wallMaterial);
    wallMesh.position.set(0, H / 2, 0);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    scene.add(wallMesh);

    // Borda frontal do muro (detalhe)
    const edgeGeometry = new THREE.BoxGeometry(wallWidth + 0.1, H, 0.1);
    const edgeMaterial = new THREE.MeshStandardMaterial({
        color: 0x6b5a4d,
        metalness: 0.1,
        roughness: 0.9
    });
    const edgeMesh = new THREE.Mesh(edgeGeometry, edgeMaterial);
    edgeMesh.position.set(0, H / 2, wallDepth / 2 + 0.05);
    edgeMesh.castShadow = true;
    edgeMesh.receiveShadow = true;
    scene.add(edgeMesh);

    // Linhas verticais no muro (para efeito visual)
    const lineMaterial = new THREE.LineBasicMaterial({ color: 0x5a4843, linewidth: 1 });
    for (let i = -1; i <= 1; i += 0.5) {
        const points = [
            new THREE.Vector3(i * 0.15, 0, wallDepth / 2),
            new THREE.Vector3(i * 0.15, H, wallDepth / 2)
        ];
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, lineMaterial);
        scene.add(line);
    }
}

function drawPressureDistribution(result) {
    // Remove old meshes
    if (pressureMesh) scene.remove(pressureMesh);
    if (waterMesh) scene.remove(waterMesh);
    if (forceMesh) scene.remove(forceMesh);
    if (waterLevelMesh) scene.remove(waterLevelMesh);

    if (!result) return;

    const H = state.H;
    const pressureDist = result.pressure_distribution;
    const waterDist = result.water_pressure_distribution;

    // Scale para pressão (escala visual)
    const maxPressure = Math.max(
        ...pressureDist.map(p => p.pressure),
        ...waterDist.map(p => p.pressure),
        1
    );
    const pressureScale = 2.5 / maxPressure;

    // Posição do diagrama
    const diagramX = -3.5;
    const diagramZ = 0;

    // === MURO COM ESCALA ===
    // Linhas de escala vertical (a cada metro)
    const linesMaterial = new THREE.LineBasicMaterial({ color: 0x95a5a6, linewidth: 1 });
    for (let i = 0; i <= H; i++) {
        const points = [
            new THREE.Vector3(-1.2, H - i, 0),
            new THREE.Vector3(-0.8, H - i, 0)
        ];
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, linesMaterial);
        scene.add(line);
    }

    // === DIAGRAMA DE PRESSÃO DO SOLO ===
    const soilPoints = [];
    for (let i = 0; i < pressureDist.length; i++) {
        const depth = pressureDist[i].depth;
        const pressure = pressureDist[i].pressure;
        const xPos = pressure * pressureScale;
        const yPos = H - depth;
        soilPoints.push(new THREE.Vector2(xPos, yPos));
    }
    soilPoints.push(new THREE.Vector2(0, 0));

    const soilShape = new THREE.Shape(soilPoints);
    const soilGeometry = new THREE.ShapeGeometry(soilShape);
    const soilMaterial = new THREE.MeshStandardMaterial({
        color: 0xa0826d,
        metalness: 0.0,
        roughness: 0.8,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide
    });
    pressureMesh = new THREE.Mesh(soilGeometry, soilMaterial);
    pressureMesh.position.set(diagramX, 0, diagramZ);
    pressureMesh.scale.z = 0.15;
    pressureMesh.castShadow = true;
    pressureMesh.receiveShadow = true;
    scene.add(pressureMesh);

    // Borda do diagrama de solo
    const soilEdgePoints = [];
    for (let i = 0; i < pressureDist.length; i++) {
        const depth = pressureDist[i].depth;
        const pressure = pressureDist[i].pressure;
        const xPos = pressure * pressureScale;
        const yPos = H - depth;
        soilEdgePoints.push(new THREE.Vector3(xPos + diagramX, yPos, diagramZ + 0.1));
    }
    soilEdgePoints.push(new THREE.Vector3(diagramX, 0, diagramZ + 0.1));

    const soilLineGeometry = new THREE.BufferGeometry().setFromPoints(soilEdgePoints);
    const soilLineMaterial = new THREE.LineBasicMaterial({ color: 0x7d6b5e, linewidth: 2 });
    const soilEdgeLine = new THREE.Line(soilLineGeometry, soilLineMaterial);
    scene.add(soilEdgeLine);

    // === DIAGRAMA DE PRESSÃO DA ÁGUA ===
    if (result.water_force > 0.1 && state.hw > 0) {
        const waterPoints = [];
        for (let i = 0; i < waterDist.length; i++) {
            const depth = waterDist[i].depth;
            const pressure = waterDist[i].pressure;
            const xPos = pressure * pressureScale;
            const yPos = H - depth;
            waterPoints.push(new THREE.Vector2(xPos, yPos));
        }
        waterPoints.push(new THREE.Vector2(0, H - state.hw));

        const waterShape = new THREE.Shape(waterPoints);
        const waterGeometry = new THREE.ShapeGeometry(waterShape);
        const waterMaterial = new THREE.MeshStandardMaterial({
            color: 0x3498db,
            metalness: 0.1,
            roughness: 0.4,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });
        waterMesh = new THREE.Mesh(waterGeometry, waterMaterial);
        waterMesh.position.set(diagramX, 0, diagramZ + 0.1);
        waterMesh.scale.z = 0.15;
        waterMesh.castShadow = true;
        waterMesh.receiveShadow = true;
        scene.add(waterMesh);

        // Borda do diagrama de água
        const waterEdgePoints = [];
        for (let i = 0; i < waterDist.length; i++) {
            const depth = waterDist[i].depth;
            const pressure = waterDist[i].pressure;
            const xPos = pressure * pressureScale;
            const yPos = H - depth;
            waterEdgePoints.push(new THREE.Vector3(xPos + diagramX, yPos, diagramZ + 0.15));
        }
        waterEdgePoints.push(new THREE.Vector3(diagramX, H - state.hw, diagramZ + 0.15));

        const waterLineGeometry = new THREE.BufferGeometry().setFromPoints(waterEdgePoints);
        const waterLineMaterial = new THREE.LineBasicMaterial({ color: 0x2980b9, linewidth: 2 });
        const waterEdgeLine = new THREE.Line(waterLineGeometry, waterLineMaterial);
        scene.add(waterEdgeLine);

        // Linha de nível d'água
        const waterLevelPoints = [
            new THREE.Vector3(diagramX - 0.5, H - state.hw, diagramZ),
            new THREE.Vector3(diagramX + maxPressure * pressureScale + 0.5, H - state.hw, diagramZ)
        ];
        const waterLevelGeometry = new THREE.BufferGeometry().setFromPoints(waterLevelPoints);
        const waterLevelLineMaterial = new THREE.LineBasicMaterial({
            color: 0x2980b9,
            linewidth: 1,
            dashed: true
        });
        waterLevelMesh = new THREE.Line(waterLevelGeometry, waterLevelLineMaterial);
        scene.add(waterLevelMesh);
    }

    // === VETOR DE FORÇA RESULTANTE ===
    const forceArrowGroup = new THREE.Group();
    const forceArrowLength = Math.min(result.total_force / 12, 3);
    const forceMagnitude = result.total_force;

    // Arrow principal
    const arrowDir = new THREE.Vector3(-1, 0, 0);
    const arrowOrigin = new THREE.Vector3(
        0.6,
        H - result.total_center_of_pressure,
        0
    );

    const arrowHelper = new THREE.ArrowHelper(
        arrowDir,
        arrowOrigin,
        forceArrowLength,
        0xe74c3c,
        0.5,
        0.35
    );
    forceArrowGroup.add(arrowHelper);

    // Ponto de aplicação - esfera destacada
    const pointGeometry = new THREE.SphereGeometry(0.2, 32, 32);
    const pointMaterial = new THREE.MeshStandardMaterial({
        color: 0xe74c3c,
        metalness: 0.6,
        roughness: 0.3,
        emissive: 0xff5722,
        emissiveIntensity: 0.3
    });
    const pointMesh = new THREE.Mesh(pointGeometry, pointMaterial);
    pointMesh.position.set(arrowOrigin.x, arrowOrigin.y, arrowOrigin.z);
    pointMesh.castShadow = true;
    forceArrowGroup.add(pointMesh);

    // Anel ao redor do ponto de aplicação
    const ringGeometry = new THREE.TorusGeometry(0.35, 0.05, 16, 32);
    const ringMaterial = new THREE.MeshStandardMaterial({
        color: 0xff6b6b,
        metalness: 0.4,
        roughness: 0.5,
        emissive: 0xff5722,
        emissiveIntensity: 0.2
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.position.copy(pointMesh.position);
    ring.rotation.y = Math.PI / 4;
    ring.castShadow = true;
    forceArrowGroup.add(ring);

    forceMesh = forceArrowGroup;
    scene.add(forceMesh);
}

function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
}

function updateLabels() {
    document.getElementById("labelH").textContent = state.H.toFixed(1);
    document.getElementById("labelBeta").textContent = state.beta.toFixed(0);
    document.getElementById("labelPhi").textContent = state.phi.toFixed(0);
    document.getElementById("labelGamma").textContent = state.gamma.toFixed(1);
    document.getElementById("labelHw").textContent = state.hw.toFixed(1);
    document.getElementById("labelQ").textContent = state.q.toFixed(0);
}

function updateResults() {
    if (!state.result) return;

    const r = state.result;
    const formatter = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 3 });

    document.querySelector("#resultKa .result-value").textContent = r.ka.toFixed(4);
    document.querySelector("#resultSoilForce .result-value").textContent = formatter.format(r.soil_force) + " kN/m";
    document.querySelector("#resultWaterForce .result-value").textContent = formatter.format(r.water_force) + " kN/m";
    document.querySelector("#resultTotalForce .result-value").textContent = formatter.format(r.total_force) + " kN/m";
    document.querySelector("#resultCOP .result-value").textContent = r.total_center_of_pressure.toFixed(2) + " m";
    document.querySelector("#resultMoment .result-value").textContent = formatter.format(r.moment_at_base) + " kN·m/m";

    // Desenhar gráfico de pressão
    drawPressureChart(r);
}

function drawPressureChart(result) {
    const chartContainer = document.getElementById("pressureChart");
    if (!chartContainer) return;

    const width = chartContainer.clientWidth;
    const height = chartContainer.clientHeight;
    const margin = { top: 10, right: 10, bottom: 20, left: 35 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;

    // Achar máximas pressões
    const maxPressure = Math.max(
        ...result.pressure_distribution.map(p => p.pressure),
        ...result.water_pressure_distribution.map(p => p.pressure),
        1
    );

    // Criar SVG
    let svg = chartContainer.querySelector("svg");
    if (svg) svg.remove();

    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", width);
    svg.setAttribute("height", height);
    svg.setAttribute("style", "background: white;");
    chartContainer.appendChild(svg);

    // Background
    const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    bg.setAttribute("width", width);
    bg.setAttribute("height", height);
    bg.setAttribute("fill", "white");
    svg.appendChild(bg);

    // Eixos
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("transform", `translate(${margin.left},${margin.top})`);
    svg.appendChild(g);

    // Eixo Y (profundidade)
    const axisY = document.createElementNS("http://www.w3.org/2000/svg", "line");
    axisY.setAttribute("x1", 0);
    axisY.setAttribute("y1", 0);
    axisY.setAttribute("x2", 0);
    axisY.setAttribute("y2", plotHeight);
    axisY.setAttribute("stroke", "#333");
    axisY.setAttribute("stroke-width", "1");
    g.appendChild(axisY);

    // Eixo X (pressão)
    const axisX = document.createElementNS("http://www.w3.org/2000/svg", "line");
    axisX.setAttribute("x1", 0);
    axisX.setAttribute("y1", plotHeight);
    axisX.setAttribute("x2", plotWidth);
    axisX.setAttribute("y2", plotHeight);
    axisX.setAttribute("stroke", "#333");
    axisX.setAttribute("stroke-width", "1");
    g.appendChild(axisX);

    // Labels dos eixos
    const labelY = document.createElementNS("http://www.w3.org/2000/svg", "text");
    labelY.setAttribute("x", -plotHeight / 2);
    labelY.setAttribute("y", -25);
    labelY.setAttribute("transform", "rotate(-90)");
    labelY.setAttribute("text-anchor", "middle");
    labelY.setAttribute("font-size", "11");
    labelY.setAttribute("fill", "#666");
    labelY.textContent = "Profundidade (m)";
    g.appendChild(labelY);

    const labelX = document.createElementNS("http://www.w3.org/2000/svg", "text");
    labelX.setAttribute("x", plotWidth / 2);
    labelX.setAttribute("y", plotHeight + 18);
    labelX.setAttribute("text-anchor", "middle");
    labelX.setAttribute("font-size", "11");
    labelX.setAttribute("fill", "#666");
    labelX.textContent = "Pressão (kPa)";
    g.appendChild(labelX);

    // Escala
    const scaleX = plotWidth / maxPressure;
    const scaleY = plotHeight / state.H;

    // Grid horizontal (profundidade)
    for (let i = 0; i <= state.H; i += 1) {
        const y = plotHeight - i * scaleY;
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", -3);
        line.setAttribute("x2", 0);
        line.setAttribute("y1", y);
        line.setAttribute("y2", y);
        line.setAttribute("stroke", "#999");
        line.setAttribute("stroke-width", "0.5");
        g.appendChild(line);

        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", -8);
        text.setAttribute("y", y + 3);
        text.setAttribute("font-size", "9");
        text.setAttribute("text-anchor", "end");
        text.setAttribute("fill", "#666");
        text.textContent = i;
        g.appendChild(text);
    }

    // Desenhar curva de pressão do solo
    let pathDataSoil = "M 0 " + plotHeight;
    for (const point of result.pressure_distribution) {
        const x = point.pressure * scaleX;
        const y = plotHeight - (state.H - point.depth) * scaleY;
        pathDataSoil += ` L ${x} ${y}`;
    }
    pathDataSoil += ` L 0 0`;

    const pathSoil = document.createElementNS("http://www.w3.org/2000/svg", "path");
    pathSoil.setAttribute("d", pathDataSoil);
    pathSoil.setAttribute("fill", "#a0826d");
    pathSoil.setAttribute("opacity", "0.6");
    pathSoil.setAttribute("stroke", "#7d6b5e");
    pathSoil.setAttribute("stroke-width", "1.5");
    g.appendChild(pathSoil);

    // Desenhar curva de pressão da água
    if (result.water_force > 0.1) {
        let pathDataWater = `M 0 ${plotHeight - (state.H - state.hw) * scaleY}`;
        for (const point of result.water_pressure_distribution) {
            if (point.depth >= state.hw) {
                const x = point.pressure * scaleX;
                const y = plotHeight - (state.H - point.depth) * scaleY;
                pathDataWater += ` L ${x} ${y}`;
            }
        }
        pathDataWater += ` L 0 ${plotHeight - (state.H - state.hw) * scaleY}`;

        const pathWater = document.createElementNS("http://www.w3.org/2000/svg", "path");
        pathWater.setAttribute("d", pathDataWater);
        pathWater.setAttribute("fill", "#3498db");
        pathWater.setAttribute("opacity", "0.5");
        pathWater.setAttribute("stroke", "#2980b9");
        pathWater.setAttribute("stroke-width", "1.5");
        g.appendChild(pathWater);

        // Linha do nível de água
        const hwLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
        const hwY = plotHeight - (state.H - state.hw) * scaleY;
        hwLine.setAttribute("x1", 0);
        hwLine.setAttribute("x2", plotWidth);
        hwLine.setAttribute("y1", hwY);
        hwLine.setAttribute("y2", hwY);
        hwLine.setAttribute("stroke", "#2980b9");
        hwLine.setAttribute("stroke-width", "0.5");
        hwLine.setAttribute("stroke-dasharray", "3,3");
        g.appendChild(hwLine);
    }
}

async function calculate() {
    try {
        const response = await fetch(`${API_URL}/calculate`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                H: state.H,
                beta: state.beta,
                phi: state.phi,
                gamma: state.gamma,
                hw: state.hw,
                gamma_w: state.gamma_w,
                q: state.q
            })
        });

        if (!response.ok) {
            throw new Error(`Erro: ${response.status}`);
        }

        state.result = await response.json();
        updateResults();
        drawWall(state.H);
        drawPressureDistribution(state.result);
    } catch (error) {
        console.error("Erro ao calcular:", error);
    }
}

// Event listeners
document.getElementById("sliderH").addEventListener("input", (e) => {
    state.H = parseFloat(e.target.value);
    updateLabels();
    calculate();
});

document.getElementById("sliderBeta").addEventListener("input", (e) => {
    state.beta = parseFloat(e.target.value);
    updateLabels();
    calculate();
});

document.getElementById("sliderPhi").addEventListener("input", (e) => {
    state.phi = parseFloat(e.target.value);
    updateLabels();
    calculate();
});

document.getElementById("sliderGamma").addEventListener("input", (e) => {
    state.gamma = parseFloat(e.target.value);
    updateLabels();
    calculate();
});

document.getElementById("sliderHw").addEventListener("input", (e) => {
    state.hw = parseFloat(e.target.value);
    updateLabels();
    calculate();
});

document.getElementById("sliderQ").addEventListener("input", (e) => {
    state.q = parseFloat(e.target.value);
    updateLabels();
    calculate();
});

// Initialize
document.addEventListener("DOMContentLoaded", () => {
    initThreeJS();
    updateLabels();
    calculate();
});
