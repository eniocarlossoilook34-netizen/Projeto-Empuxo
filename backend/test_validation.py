"""
Validação do cálculo contra caso de referência (caso de livro-texto).

Caso de teste: Muro de 4m, solo com φ=30°, γ=18kN/m³, sem água, sem sobrecarga.
Terrapleno horizontal (β=0).

Cálculo manual (Rankine):
- Ka = tan²(45° - φ/2) = tan²(45° - 15°) = tan²(30°) = (1/√3)² = 1/3 ≈ 0.3333
- Pressão máxima (na base): σ_h = Ka * γ * H = (1/3) * 18 * 4 = 24 kPa
- Força resultante: E_a = (1/2) * Ka * γ * H² = (1/2) * (1/3) * 18 * 4² = (1/2) * (1/3) * 18 * 16 = 48 kN/m
- Centro de pressão (da base): h = H/3 = 4/3 ≈ 1.333 m

Referência: Gerscovich, D. (2016). "Estabilidade de Taludes e Encostas", cap. 4.
            ou qualquer livro de Mecânica dos Solos (ex: Caputo, Verruijt).
"""

import math
from empuxo_calculator import calculate_rankine_active_pressure

def test_reference_case():
    """Testa o caso de referência: H=4m, φ=30°, γ=18kN/m³"""

    # Parâmetros do caso de referência
    H = 4.0  # altura do muro (m)
    beta = 0.0  # terrapleno horizontal
    phi = 30.0  # ângulo de atrito interno (graus)
    gamma = 18.0  # peso específico do solo (kN/m³)
    hw = 0.0  # sem água
    q = 0.0  # sem sobrecarga

    # Cálculo
    result = calculate_rankine_active_pressure(H, beta, phi, gamma, hw, q=q)

    # Valores esperados (cálculo manual)
    ka_expected = 1.0 / 3.0  # tan²(30°) = 1/3
    force_expected = 48.0  # kN/m
    cop_expected = 4.0 / 3.0  # H/3 = 1.333 m da base
    max_pressure_expected = 24.0  # kPa

    # Validações
    print("=" * 60)
    print("VALIDAÇÃO: Caso de Referência (Muro 4m, φ=30°, γ=18kN/m³)")
    print("=" * 60)

    # Ka
    print(f"\n1. Coeficiente de empuxo ativo (Ka):")
    print(f"   Esperado: {ka_expected:.6f}")
    print(f"   Calculado: {result.ka:.6f}")
    diff_ka = abs(result.ka - ka_expected) / ka_expected * 100
    print(f"   Diferença: {diff_ka:.4f}%")
    assert diff_ka < 0.1, f"Ka fora de tolerância: {diff_ka}%"

    # Pressão máxima na base
    p_max = result.pressure_distribution[-1].pressure
    print(f"\n2. Pressão máxima na base (z=H=4m):")
    print(f"   Esperado: {max_pressure_expected:.6f} kPa")
    print(f"   Calculado: {p_max:.6f} kPa")
    diff_p_max = abs(p_max - max_pressure_expected) / max_pressure_expected * 100
    print(f"   Diferença: {diff_p_max:.4f}%")
    assert diff_p_max < 0.1, f"Pressão máxima fora de tolerância: {diff_p_max}%"

    # Força resultante
    print(f"\n3. Força resultante (kN/m):")
    print(f"   Esperado: {force_expected:.6f} kN/m")
    print(f"   Calculado: {result.total_force:.6f} kN/m")
    diff_force = abs(result.total_force - force_expected) / force_expected * 100
    print(f"   Diferença: {diff_force:.4f}%")
    assert diff_force < 0.1, f"Força fora de tolerância: {diff_force}%"

    # Centro de pressão (profundidade da base)
    print(f"\n4. Centro de pressão (profundidade a partir da base):")
    print(f"   Esperado: {cop_expected:.6f} m")
    print(f"   Calculado: {result.total_center_of_pressure:.6f} m")
    diff_cop = abs(result.total_center_of_pressure - cop_expected) / cop_expected * 100
    print(f"   Diferença: {diff_cop:.4f}%")
    assert diff_cop < 0.1, f"Centro de pressão fora de tolerância: {diff_cop}%"

    print("\n" + "=" * 60)
    print("✓ VALIDAÇÃO APROVADA - Todos os testes passaram!")
    print("=" * 60)

    return result

def test_with_water():
    """Testa o caso com nível d'água (hw=2m)"""
    H = 4.0
    beta = 0.0
    phi = 30.0
    gamma = 18.0
    hw = 2.0
    gamma_w = 9.81
    q = 0.0

    result = calculate_rankine_active_pressure(H, beta, phi, gamma, hw, gamma_w, q)

    print("\n" + "=" * 60)
    print("TESTE COM ÁGUA: H=4m, φ=30°, γ=18kN/m³, hw=2m")
    print("=" * 60)

    print(f"\nForça do solo: {result.soil_force:.4f} kN/m")
    print(f"Força da água: {result.water_force:.4f} kN/m")
    print(f"Força total: {result.total_force:.4f} kN/m")
    print(f"Centro de pressão total: {result.total_center_of_pressure:.4f} m")

    # Validação rápida: força da água deve ser positiva
    assert result.water_force > 0, "Força da água deve ser positiva com hw > 0"
    assert result.total_force > result.soil_force, "Força total deve ser maior que força do solo com água"

    print("\n✓ Teste com água passou!")

def test_with_surcharge():
    """Testa o caso com sobrecarga (q=10kN/m²)"""
    H = 4.0
    beta = 0.0
    phi = 30.0
    gamma = 18.0
    hw = 0.0
    q = 10.0

    result = calculate_rankine_active_pressure(H, beta, phi, gamma, hw, q=q)

    print("\n" + "=" * 60)
    print("TESTE COM SOBRECARGA: H=4m, φ=30°, γ=18kN/m³, q=10kN/m²")
    print("=" * 60)

    print(f"\nForça resultante: {result.total_force:.4f} kN/m")

    # Validação: força com sobrecarga > força sem sobrecarga
    result_no_surcharge = calculate_rankine_active_pressure(H, beta, phi, gamma, hw, q=0)
    assert result.total_force > result_no_surcharge.total_force, \
        "Força com sobrecarga deve ser maior que sem sobrecarga"

    print("✓ Teste com sobrecarga passou!")

if __name__ == "__main__":
    # Rodar validações
    result = test_reference_case()
    test_with_water()
    test_with_surcharge()

    print("\n" + "=" * 60)
    print("RESUMO: Todos os testes de validação passaram com sucesso!")
    print("=" * 60)
