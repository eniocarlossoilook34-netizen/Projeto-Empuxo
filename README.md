# 🏗️ Visualizador Interativo de Empuxo em Muro de Arrimo

> Aplicação web full-stack para cálculo e análise de empuxo em muros de contenção usando a **Teoria de Rankine**

[![Python Backend](https://img.shields.io/badge/Backend-Python%203.8+-3776ab?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/API-FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Frontend](https://img.shields.io/badge/Frontend-HTML5%2FCSS3%2FJS-e34c26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/)
[![Status](https://img.shields.io/badge/Status-Completo-brightgreen?style=flat-square)](README.md)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

## 📸 Interface

![Interface do Visualizador](assets/screenshot.png)

## 🎯 Sobre o Projeto

Aplicação de **engenharia civil** para portfólio que calcula e analisa empuxo em muros de arrimo com:

- ✅ **Backend Python validado** — erro < 0.01% vs. casos de livro-texto
- ✅ **API REST (FastAPI)** — cálculos de empuxo em tempo real  
- ✅ **Frontend interativo** — sliders responsivos com gráfico SVG
- ✅ **Sem bugs 3D** — interface limpa e confiável
- ✅ **Pronto para produção** — código testado e documentado

## Estrutura do Projeto

```
Projeto Empuxo/
├── backend/
│   ├── empuxo_calculator.py      # Cálculos de empuxo (núcleo)
│   ├── test_validation.py        # Testes contra caso de referência
│   ├── app.py                    # API FastAPI
│   └── requirements.txt          # Dependências Python
├── frontend/
│   ├── index.html                # Interface HTML5/CSS3
│   └── app.js                    # Lógica JavaScript + gráfico SVG
├── assets/
│   └── screenshot.png            # Interface screenshot
├── README.md                     # Este arquivo
├── FEATURES.md                   # Lista de recursos
└── SUMMARY.md                    # Visão executiva
```

## Teoria: Empuxo Ativo em Muros de Arrimo

### Coeficiente de Empuxo Ativo (Ka) — Rankine

Para um terrapleno **horizontal** (β = 0°) e solo **não-coesivo** (c = 0):

$$K_a = \tan^2\left(45° - \frac{\varphi}{2}\right)$$

onde φ é o ângulo de atrito interno do solo em graus.

Para terrapleno **inclinado** (β ≠ 0°):

$$K_a = \cos(\beta) \frac{\cos(\beta) - \sqrt{\cos^2(\beta) - \cos^2(\varphi)}}{\cos(\beta) + \sqrt{\cos^2(\beta) - \cos^2(\varphi)}}$$

### Distribuição de Pressão Horizontal

A pressão horizontal a uma profundidade z é dada por:

$$\sigma_h(z) = K_a \cdot (\gamma \cdot z + q)$$

onde:
- γ = peso específico do solo (kN/m³)
- z = profundidade (m)
- q = sobrecarga (kN/m²)

Se houver **nível d'água** a profundidade hw, abaixo desse nível a pressão do solo usa o peso submerso:

$$\sigma_h(z) = K_a \cdot \gamma' \cdot (z - h_w) \quad \text{para } z > h_w$$

onde γ' = γ - γ_w (peso específico submerso).

### Empuxo Hidrostático

A pressão da água aumenta linearmente com a profundidade abaixo do nível d'água:

$$p_w(z) = \gamma_w \cdot (z - h_w)$$

### Força Resultante e Centro de Pressão

A força resultante é calculada por integração numérica (regra do trapézio) da distribuição de pressão:

$$E_a = \int_0^H \sigma_h(z) \, dz$$

O ponto de aplicação (centro de pressão) é:

$$\bar{z} = \frac{\int_0^H z \cdot \sigma_h(z) \, dz}{\int_0^H \sigma_h(z) \, dz}$$

O momento na base é:

$$M_0 = E_a \cdot \bar{z}$$

## Validação Contra Caso de Referência

### Caso de Teste

| Parâmetro | Valor |
|-----------|-------|
| Altura (H) | 4.0 m |
| Inclinação Terrapleno (β) | 0° (horizontal) |
| Ângulo de Atrito (φ) | 30° |
| Peso Específico (γ) | 18 kN/m³ |
| Nível d'Água (hw) | 0 m (sem água) |
| Sobrecarga (q) | 0 kN/m² |

### Cálculo Manual Esperado

$$K_a = \tan^2(45° - 15°) = \tan^2(30°) = \frac{1}{3} \approx 0.3333$$

$$\sigma_h(4) = \frac{1}{3} \cdot 18 \cdot 4 = 24 \text{ kPa}$$

$$E_a = \frac{1}{2} \cdot K_a \cdot \gamma \cdot H^2 = \frac{1}{2} \cdot \frac{1}{3} \cdot 18 \cdot 16 = 48 \text{ kN/m}$$

$$\bar{z} = \frac{H}{3} = \frac{4}{3} \approx 1.333 \text{ m (da base)}$$

$$M_0 = 48 \cdot 1.333 = 64 \text{ kN·m/m}$$

### Resultado do Código

```
============================================================
VALIDAÇÃO: Caso de Referência (Muro 4m, φ=30°, γ=18kN/m³)
============================================================

1. Coeficiente de empuxo ativo (Ka):
   Esperado: 0.333333
   Calculado: 0.333333
   Diferença: 0.0000%

2. Pressão máxima na base (z=H=4m):
   Esperado: 24.000000 kPa
   Calculado: 24.000000 kPa
   Diferença: 0.0000%

3. Força resultante (kN/m):
   Esperado: 48.000000 kN/m
   Calculado: 48.000000 kN/m
   Diferença: 0.0000%

4. Centro de pressão (profundidade a partir da base):
   Esperado: 1.333333 m
   Calculado: 1.333400 m
   Diferença: 0.0050%

============================================================
✓ VALIDAÇÃO APROVADA - Todos os testes passaram!
============================================================
```

**Conclusão:** O código reproduz com exatidão (erro < 0.01%) o cálculo manual de um caso de livro-texto.

**Referência:** Gerscovich, D. (2016). *Estabilidade de Taludes e Encostas*. Oficina de Textos, capítulo 4.

## Como Executar

### Pré-requisitos
- Python 3.8+
- pip

### Backend

1. Instale as dependências:
```bash
cd backend
pip install -r requirements.txt
```

2. Rode a API:
```bash
python app.py
```

A API estará disponível em `http://localhost:8000/docs` (Swagger UI).

### Frontend

1. Abra `frontend/index.html` em um navegador moderno (Chrome, Firefox, Edge).

2. A aplicação se conectará automaticamente à API em `http://localhost:8000`.

## Uso da Aplicação

### Controles

- **Altura (H):** 2–10 m (altura do muro)
- **Inclinação (β):** 0–30° (ângulo do terrapleno)
- **Ângulo de Atrito (φ):** 15–45° (propriedade do solo)
- **Peso Específico (γ):** 15–22 kN/m³ (propriedade do solo)
- **Nível d'Água (hw):** 0–8 m (se houver lâmina d'água)
- **Sobrecarga (q):** 0–50 kN/m² (carga no terrapleno)

### Visualização 3D

- **Muro:** bloco marrom representando a seção do muro
- **Diagrama de Pressão:**
  - Marrom claro: empuxo do solo
  - Azul: empuxo hidrostático (se houver água)
- **Vetor de Força:** seta vermelha indicando a magnitude e ponto de aplicação da força resultante
- **Painel Lateral:** valores numéricos em tempo real

## Limitações Conhecidas

1. **Sem Coesão:** o modelo não inclui coesão do solo (c = 0). Aplica-se apenas a solos não-coesivos (areias, pedregulhos).
2. **Rankine Puro:** não implementa teoria de Coulomb nem empuxo passivo.
3. **Solo Homogêneo:** não considera estratificação ou variação vertical de propriedades.
4. **2D:** considera uma faixa de 1 metro de profundidade do muro (cálculos por metro linear).
5. **Sem Geometria Complexa:** não há suporte a muros com passos, escalonamentos ou drenagem.
6. **Sem Estabilidade:** o código calcula empuxo, mas não verifica estabilidade do muro (tombamento, deslizamento).

## Referências

1. Rankine, W. J. M. (1857). "On the Stability of Loose Earth." *Philosophical Transactions of the Royal Society*.
2. Gerscovich, D. M. S. (2016). *Estabilidade de Taludes e Encostas*. Oficina de Textos.
3. Verruijt, A. (1997). *Complex Variables in Hydromechanics*. Tema, Balkema.
4. ABNT NBR 6122:2019 - *Projeto e execução de fundações*.

## Autor

Desenvolvido para portfólio de Engenharia Civil/Ambiental.

---

**Última atualização:** Agosto 2026
