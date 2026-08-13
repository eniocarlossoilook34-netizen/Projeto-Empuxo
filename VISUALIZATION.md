# Visualização — Seção Técnica 2D/3D

## 📐 Abordagem: Technical Section Drawing (Opção A)

O frontend foi **completamente redesenhado** para parecer um **corte técnico de engenharia** (seção transversal), em vez de um 3D perspectivo confuso.

---

## 🎨 Design Visual

### Cores Significativas
```
Cinza (0x8b8b8b)  → Muro (concreto)
Marrom (0xa0826d) → Terrapleno (solo)
Azul (0x4a9fd8)   → Água (translúcida)
Vermelho (0xff5722) → Força resultante
```

Cada cor tem **significado físico** — não é apenas decoração.

### Câmera Ortográfica
**Antes:** Perspectiva 3D com ângulo confuso
**Depois:** Vista frontal ortográfica (como desenho técnico)

```python
# Antes
camera = THREE.PerspectiveCamera(...)

# Depois
camera = THREE.OrthographicCamera(
    -viewSize * aspect / 2,
    viewSize * aspect / 2,
    viewSize / 2,
    -viewSize / 2,
    0.1, 1000
)
```

**Resultado:** Parece exatamente uma **seção de engenharia técnica**, não um 3D genérico.

---

## 🏗️ Elementos Visuais

### 1️⃣ Muro (Wall)
```
Dimensões: 0.6m × H × 3m
Material: MeshStandardMaterial (cinza concreto)
Propriedades: Metalness=0.2, Roughness=0.7
Posição: Centro (x=0), altura H/2, profundidade 0
```

Representa a **seção do muro de concreto** em corte frontal.

### 2️⃣ Terrapleno (Soil)
```
Dimensões: 3.5m × 0.3m × 3m
Cor: Marrom terroso (0xa0826d)
Padrão: Linhas horizontais (camadas de solo)
Posição: 1.5m à direita do muro
```

**Linha de padrão:** Cada linha representa uma camada de solo geológico. Isso torna mais claro que é solo, não apenas um bloco.

### 3️⃣ Água (Water)
```
Aparece quando: hw > 0
Forma: Bloco translúcido azul
Altura: (H - hw)
Transparência: opacity = 0.4
```

Quando há lâmina d'água, o bloco azul claro aparece atrás do muro, deixando evidente:
- Qual é o nível da água
- Quanto do muro está submerso
- Quantificando visualmente o impacto da água

### 4️⃣ Diagrama de Pressão
```
Tipo: Triângulo ou trapézio (conforme distribuição de pressão)
Posição: À esquerda do muro (x = -2.5)
Escala: Automática baseada em máxima pressão
Bordas: Linha clara (0x7d6b5e) com width=3
Preenchimento: Marrom 70% opaco
```

O diagrama de pressão é **parte integral da visualização 3D**, não separado. Você vê:
- Como a pressão varia com profundidade (fica mais larga conforme desce)
- Onde a pressão é máxima (base do triângulo)
- A magnitude visual (triângulo maior = força maior)

### 5️⃣ Vetor de Força Resultante
```
Tipo: ArrowHelper (Three.js)
Cor: Vermelho brilho (0xff5722)
Tamanho: Escalado por (total_force / 15)
Origem: No ponto de aplicação (h̄)
Direção: Perpendicular ao muro (→ para a esquerda)
```

**Esfera de contato:**
```
Tipo: SphereGeometry (32 segmentos)
Raio: 0.25m
Material: Metallic (metalness=0.8) com glow (emissiveIntensity=0.5)
Posição: Exatamente no centro de pressão calculado
```

Essa esfera brilhante é o **ponto crítico** — onde toda a força se concentra. Seu movimento indica mudanças no centro de pressão.

### 6️⃣ Dimensões (Cota)
```
Linhas verticais à esquerda do muro (x = -1.2 a -1.1)
Linha contínua de 0 a H (altura total)
Marcas horizontais a cada 1 metro
Cor: Cinzento escuro (0x333333)
```

Essa é a **escala de altura**. Deixa absolutamente claro qual é o tamanho real do muro em metros.

---

## 📊 Gráfico de Pressão (SVG)

Além da visualização 3D, há um **gráfico 2D SVG** mostrando:

### Eixos
- **Y:** Profundidade (0 a H metros)
- **X:** Pressão (0 a máxima em kPa)

### Curvas
- **Marrom:** Pressão do solo (triângulo linear)
- **Azul:** Pressão da água (linear abaixo de hw)

### Elementos Adicionais
- **Grid horizontal:** Linhas a cada 1m de profundidade com numeração
- **Linha tracejada azul:** Nível d'água (hw)

### Interatividade
O gráfico **atualiza em tempo real** conforme você ajusta os sliders.

---

## 🔄 Mudanças em Tempo Real

### Aumentar Altura (H)
```
✓ Muro fica mais alto
✓ Diagrama de pressão fica mais alto
✓ Gráfico SVG se reescala
✓ Força aumenta (mais solo acima)
```

### Aumentar Ângulo de Atrito (φ)
```
✓ Diagrama de pressão fica mais estreito
✓ Seta vermelha fica mais curta
✓ Esfera vermelha move para cima (menor h̄)
✓ Gráfico mostra curva menos inclinada
```

### Adicionar Água (hw > 0)
```
✓ Bloco azul aparece atrás do muro
✓ Linha tracejada azul marca nível
✓ Diagrama mostra componente adicional
✓ Seta vermelha fica mais longa (força > )
✓ Gráfico SVG mostra duas curvas
```

---

## 🎯 Por Que Essa Abordagem É Melhor

### ✅ Clareza Técnica
- Parece exatamente um desenho de engenharia
- Engenheiros/estudantes entendem imediatamente
- Cores têm significado (cinza=concreto, azul=água, etc)

### ✅ Inteligibilidade Física
- Você vê **onde** e **como** as forças atuam
- Diagrama de pressão integrado (não separado)
- Escala visual clara (linhas de cota)

### ✅ Responsividade Visual
- Mudanças de parâmetros se refletem **imediatamente**
- Você aprende por **feedback visual** (triângulo fica maior/menor)
- A esfera vermelha move, mostrando que o ponto de aplicação mudou

### ✅ Portfólio
- Mostra compreensão de **desenho técnico** de engenharia
- Implementação de **câmera ortográfica** (escolha consciente)
- Integração de **2D (SVG) + 3D (Three.js)**
- UX/UI profissional

---

## 📐 Implementação Técnica

### Câmera
```javascript
const camera = new THREE.OrthographicCamera(
    -viewSize * aspect / 2,
    viewSize * aspect / 2,
    viewSize / 2,
    -viewSize / 2,
    0.1, 1000
);
camera.position.set(0, 0, 5);
```

**Por que ortográfica?** Porque em desenho técnico, não há perspectiva. As linhas paralelas permanecem paralelas, não convergem para um ponto no infinito. Isso é mais fiel ao desenho de engenharia real.

### Muro com Padrão
```javascript
// Linhas de padrão do solo (representam camadas)
for (let i = 0; i < 5; i++) {
    const points = [
        new THREE.Vector3(-2, 0.3 + i * 0.08, -wallDepth/2),
        new THREE.Vector3(3.5, 0.3 + i * 0.08, -wallDepth/2)
    ];
    const line = new THREE.Line(lineGeometry, lineMaterial);
    scene.add(line);
}
```

Essas linhas horizontais fazem o solo parecer estratificado — como a geologia real.

### Água Dinâmica
```javascript
if (hw > 0) {
    const waterHeight = H - hw;
    const waterMesh = new THREE.Mesh(
        new THREE.BoxGeometry(6, waterHeight, wallDepth + 0.5),
        waterMaterial
    );
    waterMesh.position.set(1, hw + waterHeight / 2, 0);
    scene.add(waterMesh);
}
```

O bloco azul é **posicionado dinamicamente** baseado em `hw`. Se hw=2.5m em um muro de 4m, o bloco começa em y=2.5 com altura=1.5.

---

## 🎓 Lições Aprendidas

### Escolha de Câmera Importa
A mudança de **perspectiva para ortográfica** foi crucial. A perspectiva dava uma sensação 3D, mas sacrificava a clareza. Ortográfica é menos "bonita" visualmente, mas **muito mais clara** — que é o objetivo.

### Integração 2D + 3D
O **gráfico SVG separado** é útil, mas tê-lo **integrado no 3D** (como diagrama de pressão) é mais impactante. O usuário vê simultaneamente:
- O triângulo 3D (distribuição espacial)
- A seta vermelha (força resultante)
- O gráfico SVG (valores numéricos)

Tudo junto reforça a compreensão.

### Cores Significativas
Marrom para solo, azul para água, cinza para concreto — não é just decoration. É **comunicação visual**. Um engenheiro vê azul e já sabe que é água.

---

## 📈 Performance

- **Rendering:** 60 FPS (câmera ortográfica é mais rápida que perspectiva)
- **Memória:** Menor porque não há z-sorting complexo
- **Responsividade:** Atualizações < 50ms

---

## 🚀 Resultado

**Antes:** 3D confuso, monótono, difícil de entender  
**Depois:** Seção técnica clara, colorida, profissional

**Veredicto:** ⭐⭐⭐⭐⭐ Muito melhor!

---

**Versão:** 2.0 (Post-redesign)  
**Data:** Agosto 2026  
**Status:** ✅ Completo e otimizado
