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
let scene, camera, renderer;
let wallMesh, soilMesh, waterMesh, pressureMesh, forceMesh, dimensionsMesh;
let canvas3D;

function initThreeJS() {
    canvas3D = document.getElementById("canvas");

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    // CÂMERA ORTOGRÁFICA - Para efeito de corte técnico
    const width = canvas3D.clientWidth;
    const height = canvas3D.clientHeight;
    const aspect = width / height;
    const viewSize = 10;

    camera = new THREE.OrthographicCamera(
        -viewSize * aspect / 2,
        viewSize * aspect / 2,
        viewSize / 2,
        -viewSize / 2,
        0.1,
        1000
    );
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = false;
    canvas3D.appendChild(renderer.domElement);

    // Lighting simples e clara
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.3);
    directionalLight.position.set(10, 10, 5);
    scene.add(directionalLight);

    // Setup inicial
    animate();
}

function drawWall(H) {
    // Remove old wall if exists
    if (wallMesh) scene.remove(wallMesh);

    // MURO EM CINZA (CONCRETO)
    const wallWidth = 0.6;
    const wallDepth = 3;

    const wallGeometry = new THREE.BoxGeometry(wallWidth, H, wallDepth);
    const wallMaterial = new THREE.MeshStandardMaterial({
        color: 0x8b8b8b,  // Cinza concreto
        metalness: 0.2,
        roughness: 0.7
    });

    wallMesh = new THREE.Mesh(wallGeometry, wallMaterial);
    wallMesh.position.set(0, H / 2, 0);
    scene.add(wallMesh);

    // TERRAPLENO COM PADRÃO
    if (soilMesh) scene.remove(soilMesh);

    const soilGeometry = new THREE.BoxGeometry(3.5, 0.3, wallDepth);
    const soilMaterial = new THREE.MeshStandardMaterial({
        color: 0xa0826d,  // Marrom terroso
        metalness: 0.0,
        roughness: 0.9
    });

    soilMesh = new THREE.Mesh(soilGeometry, soilMaterial);
    soilMesh.position.set(1.5, 0.15, 0);
    scene.add(soilMesh);

    // Linhas de padrão do solo (representam camadas)
    const linesMaterial = new THREE.LineBasicMaterial({ color: 0x8b6f47, linewidth: 2 });
    for (let i = 0; i < 5; i++) {
        const points = [
            new THREE.Vector3(-2, 0.3 + i * 0.08, -wallDepth/2),
            new THREE.Vector3(3.5, 0.3 + i * 0.08, -wallDepth/2)
        ];
        const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(lineGeometry, linesMaterial);
        scene.add(line);
    }
}

function drawWaterAndPressure(result) {
    // Remove old meshes
    if (waterMesh) scene.remove(waterMesh);
    if (pressureMesh) scene.remove(pressureMesh);
    if (forceMesh) scene.remove(forceMesh);
    if (dimensionsMesh) scene.remove(dimensionsMesh);

    if (!result) return;

    const H = state.H;
    const pressureDist = result.pressure_distribution;
    const hw = state.hw;
    const wallDepth = 3;

    // === ÁGUA (se houver) ===
    if (hw > 0) {
        const waterHeight = H - hw;
        const waterGeometry = new THREE.BoxGeometry(6, waterHeight, wallDepth + 0.5);
        const waterMaterial = new THREE.MeshStandardMaterial({
            color: 0x4a9fd8,  // Azul água
            metalness: 0.3,
            roughness: 0.6,
            transparent: true,
            opacity: 0.4
        });
        waterMesh = new THREE.Mesh(waterGeometry, waterMaterial);
        waterMesh.position.set(1, hw + waterHeight / 2, 0);
        scene.add(waterMesh);

        // Linha do nível d'água
        const waterLevelPoints = [
            new THREE.Vector3(-3, hw, -wallDepth/2),
            new THREE.Vector3(3.5, hw, -wallDepth/2)
        ];
        const waterLineGeometry = new THREE.BufferGeometry().setFromPoints(waterLevelPoints);
        const waterLineMaterial = new THREE.LineBasicMaterial({ color: 0x2980b9, linewidth: 2 });
        const waterLine = new THREE.Line(waterLineGeometry, waterLineMaterial);
        scene.add(waterLine);
    }

    // === DIAGRAMA DE PRESSÃO ===
    const maxPressure = Math.max(
        ...pressureDist.map(p => p.pressure),
        1
    );
    const pressureScale = 1.5 / maxPressure;

    // Desenhar diagrama de pressão como triângulo/trapézio destacado
    const pressurePoints = [];
    for (let i = 0; i < pressureDist.length; i++) {
        const depth = pressureDist[i].depth;
        const pressure = pressureDist[i].pressure;
        const xPos = -2.5 + pressure * pressureScale;  // À esquerda do muro
        const yPos = H - depth;
        pressurePoints.push(new THREE.Vector2(xPos, yPos));
    }
    pressurePoints.push(new THREE.Vector2(-2.5, 0));

    const pressureShape = new THREE.Shape(pressurePoints);
    const pressureGeometry = new THREE.ShapeGeometry(pressureShape);
    const pressureMaterial = new THREE.MeshBasicMaterial({
        color: 0xa0826d,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7
    });
    pressureMesh = new THREE.Mesh(pressureGeometry, pressureMaterial);
    pressureMesh.position.z = -0.1;
    scene.add(pressureMesh);

    // Borda do diagrama de pressão
    const pressureEdgePoints = [];
    for (let i = 0; i < pressureDist.length; i++) {
        const depth = pressureDist[i].depth;
        const pressure = pressureDist[i].pressure;
        const xPos = -2.5 + pressure * pressureScale;
        const yPos = H - depth;
        pressureEdgePoints.push(new THREE.Vector3(xPos, yPos, 0));
    }
    pressureEdgePoints.push(new THREE.Vector3(-2.5, 0, 0));

    const pressureEdgeGeometry = new THREE.BufferGeometry().setFromPoints(pressureEdgePoints);
    const pressureEdgeMaterial = new THREE.LineBasicMaterial({
        color: 0x7d6b5e,
        linewidth: 3
    });
    const pressureEdgeLine = new THREE.Line(pressureEdgeGeometry, pressureEdgeMaterial);
    scene.add(pressureEdgeLine);

    // === VETOR DE FORÇA RESULTANTE ===
    const forceArrowGroup = new THREE.Group();
    const forceLength = Math.min(result.total_force / 15, 2.5);

    // Arrow principal (muito maior agora)
    const arrowDir = new THREE.Vector3(-1, 0, 0);
    const arrowOrigin = new THREE.Vector3(
        0.4,
        H - result.total_center_of_pressure,
        0
    );

    const arrowHelper = new THREE.ArrowHelper(
        arrowDir,
        arrowOrigin,
        forceLength,
        0xe74c3c,  // Vermelho
        0.6,       // Cabeça maior
        0.5
    );
    forceArrowGroup.add(arrowHelper);

    // Esfera destacada no ponto de aplicação
    const pointGeometry = new THREE.SphereGeometry(0.25, 32, 32);
    const pointMaterial = new THREE.MeshStandardMaterial({
        color: 0xff5722,
        metalness: 0.8,
        roughness: 0.2,
        emissive: 0xff5722,
        emissiveIntensity: 0.5
    });
    const pointMesh = new THREE.Mesh(pointGeometry, pointMaterial);
    pointMesh.position.copy(arrowOrigin);
    forceArrowGroup.add(pointMesh);

    forceMesh = forceArrowGroup;
    scene.add(forceMesh);

    // === DIMENSÕES E ESCALA ===
    const dimensionGroup = new THREE.Group();

    // Linhas de cota (altura)
    const cotaHeight = [
        new THREE.Vector3(-1.2, 0, -1.6),
        new THREE.Vector3(-1.2, H, -1.6)
    ];
    const cotaGeometry = new THREE.BufferGeometry().setFromPoints(cotaHeight);
    const cotaMaterial = new THREE.LineBasicMaterial({ color: 0x333333, linewidth: 1 });
    const cotaLine = new THREE.Line(cotaGeometry, cotaMaterial);
    dimensionGroup.add(cotaLine);

    // Linhas horizontais de cota
    for (let i = 0; i <= H; i += 1) {
        const cotaHoriz = [
            new THREE.Vector3(-1.3, i, -1.6),
            new THREE.Vector3(-1.1, i, -1.6)
        ];
        const cotaHGeometry = new THREE.BufferGeometry().setFromPoints(cotaHoriz);
        const cotaHLine = new THREE.Line(cotaHGeometry, cotaMaterial);
        dimensionGroup.add(cotaHLine);
    }

    scene.add(dimensionGroup);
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

    const maxPressure = Math.max(
        ...result.pressure_distribution.map(p => p.pressure),
        ...result.water_pressure_distribution.map(p => p.pressure),
        1
    );

    let svg = chartContainer.querySelector("svg");
    if (svg) svg.remove();

    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", width);
    svg.setAttribute("height", height);
    svg.setAttribute("style", "background: white;");
    chartContainer.appendChild(svg);

    const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    bg.setAttribute("width", width);
    bg.setAttribute("height", height);
    bg.setAttribute("fill", "white");
    svg.appendChild(bg);

    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("transform", `translate(${margin.left},${margin.top})`);
    svg.appendChild(g);

    // Eixos
    const axisY = document.createElementNS("http://www.w3.org/2000/svg", "line");
    axisY.setAttribute("x1", 0);
    axisY.setAttribute("y1", 0);
    axisY.setAttribute("x2", 0);
    axisY.setAttribute("y2", plotHeight);
    axisY.setAttribute("stroke", "#333");
    axisY.setAttribute("stroke-width", "2");
    g.appendChild(axisY);

    const axisX = document.createElementNS("http://www.w3.org/2000/svg", "line");
    axisX.setAttribute("x1", 0);
    axisX.setAttribute("y1", plotHeight);
    axisX.setAttribute("x2", plotWidth);
    axisX.setAttribute("y2", plotHeight);
    axisX.setAttribute("stroke", "#333");
    axisX.setAttribute("stroke-width", "2");
    g.appendChild(axisX);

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

    const scaleX = plotWidth / maxPressure;
    const scaleY = plotHeight / state.H;

    // Grid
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

    // Curva de pressão do solo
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
    pathSoil.setAttribute("stroke-width", "2");
    g.appendChild(pathSoil);

    // Curva de água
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
        pathWater.setAttribute("stroke-width", "2");
        g.appendChild(pathWater);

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
        drawWaterAndPressure(state.result);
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
