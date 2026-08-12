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
let wallMesh, pressureMesh, waterMesh, forceMesh;

function initThreeJS() {
    const container = document.getElementById("canvas");

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f2f5);

    camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(8, 6, 8);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowShadowMap;
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 10, 5);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.far = 50;
    scene.add(directionalLight);

    // Grid helper
    const gridHelper = new THREE.GridHelper(20, 20, 0xcccccc, 0xeeeeee);
    scene.add(gridHelper);

    // Axes helper
    const axesHelper = new THREE.AxesHelper(5);
    scene.add(axesHelper);

    // Handle window resize
    window.addEventListener("resize", () => {
        const width = container.clientWidth;
        const height = container.clientHeight;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
    });

    animate();
}

function drawWall(H) {
    // Remove old wall if exists
    if (wallMesh) scene.remove(wallMesh);

    const wallWidth = 0.5;
    const wallDepth = 2;
    const wallGeometry = new THREE.BoxGeometry(wallWidth, H, wallDepth);
    const wallMaterial = new THREE.MeshStandardMaterial({
        color: 0x8b7355,
        metalness: 0.2,
        roughness: 0.8
    });
    wallMesh = new THREE.Mesh(wallGeometry, wallMaterial);
    wallMesh.position.set(0, H / 2, 0);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    scene.add(wallMesh);
}

function drawPressureDistribution(result) {
    // Remove old meshes
    if (pressureMesh) scene.remove(pressureMesh);
    if (waterMesh) scene.remove(waterMesh);
    if (forceMesh) scene.remove(forceMesh);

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
    const pressureScale = 3 / maxPressure; // escala para 3 metros visuais

    // Desenhar diagrama de pressão do solo
    const soilPoints = [];
    for (let i = 0; i < pressureDist.length; i++) {
        const depth = pressureDist[i].depth;
        const pressure = pressureDist[i].pressure;
        const xPos = pressure * pressureScale;
        const yPos = H - depth;
        soilPoints.push(new THREE.Vector2(xPos, yPos));
    }
    soilPoints.push(new THREE.Vector2(0, 0)); // fecha o polígono
    soilPoints.push(soilPoints[0]); // volta ao começo

    const soilShape = new THREE.Shape(soilPoints);
    const soilGeometry = new THREE.ShapeGeometry(soilShape);
    const soilMaterial = new THREE.MeshBasicMaterial({
        color: 0xa0826d,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide
    });
    const soilMesh2D = new THREE.Mesh(soilGeometry, soilMaterial);
    soilMesh2D.position.set(-3.5, 0, 0);
    soilMesh2D.scale.z = 0.1;
    pressureMesh = soilMesh2D;
    scene.add(pressureMesh);

    // Desenhar diagrama de pressão da água (se houver)
    if (result.water_force > 0.1) {
        const waterPoints = [];
        for (let i = 0; i < waterDist.length; i++) {
            const depth = waterDist[i].depth;
            const pressure = waterDist[i].pressure;
            const xPos = pressure * pressureScale;
            const yPos = H - depth;
            waterPoints.push(new THREE.Vector2(xPos, yPos));
        }
        waterPoints.push(new THREE.Vector2(0, H - state.hw)); // fecha no nível da água
        waterPoints.push(waterPoints[0]);

        const waterShape = new THREE.Shape(waterPoints);
        const waterGeometry = new THREE.ShapeGeometry(waterShape);
        const waterMaterial = new THREE.MeshBasicMaterial({
            color: 0x4a9fd8,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });
        const waterMesh2D = new THREE.Mesh(waterGeometry, waterMaterial);
        waterMesh2D.position.set(-3.5, 0, 0.1);
        waterMesh2D.scale.z = 0.1;
        waterMesh = waterMesh2D;
        scene.add(waterMesh);
    }

    // Desenhar vetor de força resultante
    const forceArrowLength = Math.min(result.total_force / 10, 3);
    const forceArrowGroup = new THREE.Group();

    // Arrow de força
    const arrowDir = new THREE.Vector3(-1, 0, 0);
    const arrowOrigin = new THREE.Vector3(
        0.5,
        H - result.total_center_of_pressure,
        0
    );
    const arrowHelper = new THREE.ArrowHelper(
        arrowDir,
        arrowOrigin,
        forceArrowLength,
        0xe74c3c,
        0.4,
        0.3
    );
    forceArrowGroup.add(arrowHelper);

    // Ponto de aplicação (esfera)
    const pointGeometry = new THREE.SphereGeometry(0.15, 16, 16);
    const pointMaterial = new THREE.MeshBasicMaterial({ color: 0xe74c3c });
    const pointMesh = new THREE.Mesh(pointGeometry, pointMaterial);
    pointMesh.position.set(0.5, H - result.total_center_of_pressure, 0);
    forceArrowGroup.add(pointMesh);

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
