import math
from dataclasses import dataclass
from typing import List, Dict, Tuple

@dataclass
class PressurePoint:
    depth: float  # profundidade em metros (0 = topo, H = base)
    pressure: float  # pressão em kPa

@dataclass
class EmpuxoResult:
    ka: float  # coeficiente de empuxo ativo
    pressure_distribution: List[PressurePoint]  # distribuição de pressão do solo
    water_pressure_distribution: List[PressurePoint]  # distribuição de pressão da água (se houver)
    soil_force: float  # força resultante do solo em kN/m
    water_force: float  # força resultante da água em kN/m
    total_force: float  # força total em kN/m
    soil_center_of_pressure: float  # profundidade do centro de pressão do solo (m)
    water_center_of_pressure: float  # profundidade do centro de pressão da água (m)
    total_center_of_pressure: float  # profundidade do centro de pressão total (m)
    moment_at_base: float  # momento na base em kN·m/m

def calculate_rankine_active_pressure(
    H: float,  # altura do muro em metros
    beta: float,  # ângulo de inclinação do terrapleno em graus
    phi: float,  # ângulo de atrito interno do solo em graus
    gamma: float,  # peso específico do solo em kN/m³
    hw: float = 0,  # nível d'água em metros (0 = sem água)
    gamma_w: float = 9.81,  # peso específico da água em kN/m³
    q: float = 0,  # sobrecarga em kN/m²
) -> EmpuxoResult:
    """
    Calcula o empuxo ativo em um muro de arrimo usando a teoria de Rankine.

    Parâmetros:
    - H: altura do muro (m)
    - beta: ângulo de inclinação do terrapleno (graus)
    - phi: ângulo de atrito interno do solo (graus)
    - gamma: peso específico do solo (kN/m³)
    - hw: nível d'água (m, 0 se sem água)
    - gamma_w: peso específico da água (kN/m³)
    - q: sobrecarga (kN/m²)

    Retorna: EmpuxoResult com pressões, forças e centros de pressão
    """

    # Conversão para radianos
    phi_rad = math.radians(phi)
    beta_rad = math.radians(beta)

    # Cálculo do coeficiente de empuxo ativo (Rankine, terrapleno inclinado)
    # Para terrapleno horizontal (beta = 0): Ka = tan²(45° - φ/2)
    # Para terrapleno inclinado: Ka = cos(β) * [cos(β) - √(cos²(β) - cos²(φ))] / [cos(β) + √(cos²(β) - cos²(φ))]

    cos_beta = math.cos(beta_rad)
    cos_phi = math.cos(phi_rad)

    if beta_rad == 0:  # terrapleno horizontal
        ka = (math.tan(math.pi/4 - phi_rad/2)) ** 2
    else:
        # Fórmula geral de Rankine para terrapleno inclinado
        discriminant = cos_beta**2 - cos_phi**2
        if discriminant < 0:
            raise ValueError(f"Ângulo de atrito φ={phi}° incompatível com inclinação β={beta}°")
        ka = cos_beta * (cos_beta - math.sqrt(discriminant)) / (cos_beta + math.sqrt(discriminant))

    # Inicializar listas de pressão
    pressure_distribution = []
    water_pressure_distribution = []

    # Número de pontos para discretização (quanto mais pontos, melhor a integração)
    n_points = 101
    depths = [i * H / (n_points - 1) for i in range(n_points)]

    # Pressões do solo
    for depth in depths:
        # Pressão efetiva do solo: σ_h = Ka * (γ * depth + q)
        # Se houver água, a pressão usa apenas a parte seca (acima da água)
        if hw > 0 and depth >= hw:
            # Pressão da água começa a atuar abaixo do nível d'água
            # Pressão efetiva do solo (submerso): Ka * γ' * (depth - hw)
            # onde γ' = γ - γ_w (peso específico submerso)
            gamma_submerged = gamma - gamma_w
            p_soil = ka * gamma_submerged * (depth - hw)
        else:
            # Pressão do solo acima da água (ou se sem água)
            p_soil = ka * (gamma * depth + q)

        pressure_distribution.append(PressurePoint(depth=depth, pressure=p_soil))

    # Pressões da água (se houver)
    if hw > 0:
        for depth in depths:
            if depth >= hw:
                p_water = gamma_w * (depth - hw)
                water_pressure_distribution.append(PressurePoint(depth=depth, pressure=p_water))
            else:
                water_pressure_distribution.append(PressurePoint(depth=depth, pressure=0))

    # Integração numérica para calcular força e centro de pressão
    # Usando regra do trapézio

    # Força e momento do solo
    soil_force = 0
    soil_moment = 0  # momento em relação à base (z=0)

    for i in range(len(depths) - 1):
        z1, z2 = depths[i], depths[i + 1]
        p1, p2 = pressure_distribution[i].pressure, pressure_distribution[i + 1].pressure
        dz = z2 - z1

        # Força no segmento (trapézio)
        dF = (p1 + p2) / 2 * dz
        soil_force += dF

        # Momento = força * distância da base = força * (H - profundidade_média)
        z_med = (z1 + z2) / 2
        soil_moment += dF * (H - z_med)

    soil_center_of_pressure = soil_moment / soil_force if soil_force > 0 else 0

    # Força e momento da água
    water_force = 0
    water_moment = 0
    water_center_of_pressure = 0

    if hw > 0:
        for i in range(len(depths) - 1):
            z1, z2 = depths[i], depths[i + 1]
            p1, p2 = water_pressure_distribution[i].pressure, water_pressure_distribution[i + 1].pressure
            dz = z2 - z1

            dF = (p1 + p2) / 2 * dz
            water_force += dF

            z_med = (z1 + z2) / 2
            water_moment += dF * (H - z_med)

        water_center_of_pressure = water_moment / water_force if water_force > 0 else 0

    # Força total e centro de pressão
    total_force = soil_force + water_force
    if total_force > 0:
        total_center_of_pressure = (soil_moment + water_moment) / total_force
    else:
        total_center_of_pressure = 0

    moment_at_base = soil_moment + water_moment

    return EmpuxoResult(
        ka=ka,
        pressure_distribution=pressure_distribution,
        water_pressure_distribution=water_pressure_distribution,
        soil_force=soil_force,
        water_force=water_force,
        total_force=total_force,
        soil_center_of_pressure=soil_center_of_pressure,
        water_center_of_pressure=water_center_of_pressure,
        total_center_of_pressure=total_center_of_pressure,
        moment_at_base=moment_at_base,
    )

def empuxo_result_to_dict(result: EmpuxoResult) -> Dict:
    """Converte EmpuxoResult para dicionário (para JSON)"""
    return {
        "ka": result.ka,
        "pressure_distribution": [
            {"depth": p.depth, "pressure": p.pressure}
            for p in result.pressure_distribution
        ],
        "water_pressure_distribution": [
            {"depth": p.depth, "pressure": p.pressure}
            for p in result.water_pressure_distribution
        ],
        "soil_force": result.soil_force,
        "water_force": result.water_force,
        "total_force": result.total_force,
        "soil_center_of_pressure": result.soil_center_of_pressure,
        "water_center_of_pressure": result.water_center_of_pressure,
        "total_center_of_pressure": result.total_center_of_pressure,
        "moment_at_base": result.moment_at_base,
    }
