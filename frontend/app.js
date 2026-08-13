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

    document.getElementById("resultKa").textContent = r.ka.toFixed(4);
    document.getElementById("resultSoilForce").textContent = formatter.format(r.soil_force) + " kN/m";
    document.getElementById("resultWaterForce").textContent = formatter.format(r.water_force) + " kN/m";
    document.getElementById("resultTotalForce").textContent = formatter.format(r.total_force) + " kN/m";
    document.getElementById("resultCOP").textContent = r.total_center_of_pressure.toFixed(2) + " m";
    document.getElementById("resultMoment").textContent = formatter.format(r.moment_at_base) + " kN·m/m";

    // Desenhar gráfico
    drawPressureChart(r);
}

function drawPressureChart(result) {
    const chartContainer = document.getElementById("chartContainer");
    if (!chartContainer) return;

    const width = chartContainer.clientWidth;
    const height = chartContainer.clientHeight;
    const margin = { top: 15, right: 15, bottom: 30, left: 45 };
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
    svg.setAttribute("style", "background: #fafafa;");
    chartContainer.appendChild(svg);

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

    // Labels dos eixos
    const labelY = document.createElementNS("http://www.w3.org/2000/svg", "text");
    labelY.setAttribute("x", -plotHeight / 2);
    labelY.setAttribute("y", -30);
    labelY.setAttribute("transform", "rotate(-90)");
    labelY.setAttribute("text-anchor", "middle");
    labelY.setAttribute("font-size", "12");
    labelY.setAttribute("font-weight", "500");
    labelY.setAttribute("fill", "#333");
    labelY.textContent = "Profundidade (m)";
    g.appendChild(labelY);

    const labelX = document.createElementNS("http://www.w3.org/2000/svg", "text");
    labelX.setAttribute("x", plotWidth / 2);
    labelX.setAttribute("y", plotHeight + 25);
    labelX.setAttribute("text-anchor", "middle");
    labelX.setAttribute("font-size", "12");
    labelX.setAttribute("font-weight", "500");
    labelX.setAttribute("fill", "#333");
    labelX.textContent = "Pressão (kPa)";
    g.appendChild(labelX);

    const scaleX = plotWidth / maxPressure;
    const scaleY = plotHeight / state.H;

    // Grid horizontal (profundidade)
    for (let i = 0; i <= state.H; i += 1) {
        const y = plotHeight - i * scaleY;
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", -5);
        line.setAttribute("x2", 0);
        line.setAttribute("y1", y);
        line.setAttribute("y2", y);
        line.setAttribute("stroke", "#999");
        line.setAttribute("stroke-width", "1");
        g.appendChild(line);

        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", -10);
        text.setAttribute("y", y + 4);
        text.setAttribute("font-size", "10");
        text.setAttribute("text-anchor", "end");
        text.setAttribute("fill", "#666");
        text.textContent = i;
        g.appendChild(text);
    }

    // Linhas de grid vertical
    const gridSteps = Math.ceil(maxPressure / 10);
    for (let i = 0; i <= gridSteps; i += 1) {
        const x = i * (maxPressure / gridSteps) * scaleX;
        const gridLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
        gridLine.setAttribute("x1", x);
        gridLine.setAttribute("x2", x);
        gridLine.setAttribute("y1", 0);
        gridLine.setAttribute("y2", plotHeight);
        gridLine.setAttribute("stroke", "#e0e0e0");
        gridLine.setAttribute("stroke-width", "0.5");
        g.appendChild(gridLine);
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
    pathSoil.setAttribute("opacity", "0.7");
    pathSoil.setAttribute("stroke", "#7d6b5e");
    pathSoil.setAttribute("stroke-width", "2");
    g.appendChild(pathSoil);

    // Curva de pressão da água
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
        pathWater.setAttribute("fill", "#4a9fd8");
        pathWater.setAttribute("opacity", "0.6");
        pathWater.setAttribute("stroke", "#2980b9");
        pathWater.setAttribute("stroke-width", "2");
        g.appendChild(pathWater);

        // Linha do nível d'água
        const hwLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
        const hwY = plotHeight - (state.H - state.hw) * scaleY;
        hwLine.setAttribute("x1", 0);
        hwLine.setAttribute("x2", plotWidth);
        hwLine.setAttribute("y1", hwY);
        hwLine.setAttribute("y2", hwY);
        hwLine.setAttribute("stroke", "#2980b9");
        hwLine.setAttribute("stroke-width", "1");
        hwLine.setAttribute("stroke-dasharray", "4,4");
        g.appendChild(hwLine);

        // Label do nível d'água
        const hwLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
        hwLabel.setAttribute("x", plotWidth - 5);
        hwLabel.setAttribute("y", hwY - 3);
        hwLabel.setAttribute("font-size", "10");
        hwLabel.setAttribute("text-anchor", "end");
        hwLabel.setAttribute("fill", "#2980b9");
        hwLabel.textContent = `hw=${state.hw.toFixed(1)}m`;
        g.appendChild(hwLabel);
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
    updateLabels();
    calculate();
});
