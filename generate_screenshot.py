"""
Gera screenshot mockup da interface para o README
"""
from PIL import Image, ImageDraw, ImageFont
import os

# Criar imagem
width, height = 1200, 900
bg_color = (240, 242, 245)
image = Image.new('RGB', (width, height), bg_color)
draw = ImageDraw.Draw(image)

# Cores
gradient_purple = (102, 126, 234)
white = (255, 255, 255)
gray_dark = (51, 51, 51)
gray_light = (153, 153, 153)
gray_lighter = (224, 224, 224)
blue_accent = (102, 126, 234)

# Fonte padrão
try:
    font_title = ImageFont.truetype("arial.ttf", 28)
    font_subtitle = ImageFont.truetype("arial.ttf", 16)
    font_label = ImageFont.truetype("arial.ttf", 14)
    font_value = ImageFont.truetype("arial.ttf", 12)
except:
    font_title = font_subtitle = font_label = font_value = ImageFont.load_default()

# Desenhar fundo gradiente (simulado com retângulos)
for i in range(height):
    r = int(102 + (122 - 102) * i / height)
    g = int(126 + (166 - 126) * i / height)
    b = int(234 + (218 - 234) * i / height)
    draw.line([(0, i), (width, i)], fill=(r, g, b))

# Painel esquerdo (controles)
left_x, left_y, left_w, left_h = 30, 40, 550, 820
draw.rectangle(
    [(left_x, left_y), (left_x + left_w, left_y + left_h)],
    fill=white, outline=gray_light, width=2
)

# Header painel esquerdo
draw.rectangle(
    [(left_x, left_y), (left_x + left_w, left_y + 80)],
    fill=gradient_purple
)
draw.text((left_x + 20, left_y + 15), "Configuração", fill=white, font=font_title)
draw.text((left_x + 20, left_y + 50), "Rankine — Solo Não Coesivo", fill=(200, 200, 220), font=font_subtitle)

# Controles
controls = [
    ("Altura (H)", "4.0 m"),
    ("Inclinação Terrapleno (β)", "0°"),
    ("Ângulo de Atrito (φ)", "30°"),
    ("Peso Específico (γ)", "18.0 kN/m³"),
    ("Nível d'Água (hw)", "0.0 m"),
    ("Sobrecarga (q)", "0 kN/m²"),
]

y_offset = left_y + 110
for label, value in controls:
    # Rótulo
    draw.text((left_x + 20, y_offset), label, fill=gray_dark, font=font_label)
    draw.text((left_x + 500, y_offset), value, fill=blue_accent, font=font_label)

    # Slider simulado
    draw.rectangle(
        [(left_x + 20, y_offset + 30), (left_x + 520, y_offset + 40)],
        fill=gray_lighter, outline=gray_light
    )
    # Cursor do slider
    cursor_x = left_x + 20 + (value.split()[0].replace('°', '').replace('m', '') and 200 or 100)
    draw.ellipse(
        [(cursor_x - 8, y_offset + 25), (cursor_x + 8, y_offset + 45)],
        fill=blue_accent
    )

    y_offset += 100

# Painel direito (resultados)
right_x, right_y, right_w, right_h = 620, 40, 550, 820
draw.rectangle(
    [(right_x, right_y), (right_x + right_w, right_y + right_h)],
    fill=white, outline=gray_light, width=2
)

# Header painel direito
draw.rectangle(
    [(right_x, right_y), (right_x + right_w, right_y + 80)],
    fill=gradient_purple
)
draw.text((right_x + 20, right_y + 15), "Resultados", fill=white, font=font_title)
draw.text((right_x + 20, right_y + 50), "Análise em Tempo Real", fill=(200, 200, 220), font=font_subtitle)

# Gráfico de pressão (simulado)
graph_y = right_y + 110
draw.rectangle(
    [(right_x + 20, graph_y), (right_x + 530, graph_y + 200)],
    fill=(250, 250, 250), outline=gray_lighter, width=1
)
draw.text((right_x + 20, graph_y + 10), "Gráfico de Pressão (kPa)", fill=blue_accent, font=font_label)

# Desenhar triângulo de pressão simulado
draw.polygon(
    [(right_x + 50, graph_y + 190), (right_x + 150, graph_y + 40), (right_x + 50, graph_y + 40)],
    fill=(160, 130, 109, 180), outline=(125, 107, 94)
)

# Legenda
leg_y = graph_y + 220
draw.text((right_x + 20, leg_y), "Legenda:", fill=blue_accent, font=font_label)
# Solo
draw.rectangle([(right_x + 20, leg_y + 35), (right_x + 40, leg_y + 55)], fill=(160, 130, 109))
draw.text((right_x + 50, leg_y + 35), "Empuxo Solo", fill=gray_dark, font=font_value)
# Água
draw.rectangle([(right_x + 300, leg_y + 35), (right_x + 320, leg_y + 55)], fill=(74, 159, 216))
draw.text((right_x + 330, leg_y + 35), "Empuxo Água", fill=gray_dark, font=font_value)

# Resultados numéricos
results_y = leg_y + 80
results = [
    ("Ka (coeficiente)", "0.3333"),
    ("Força Solo", "48.00 kN/m"),
    ("Força Água", "0.00 kN/m"),
    ("Força Total", "48.00 kN/m"),
    ("Centro de Pressão", "1.33 m"),
    ("Momento (base)", "64.0 kN·m/m"),
]

for label, value in results:
    # Box de resultado
    draw.rectangle(
        [(right_x + 20, results_y), (right_x + 530, results_y + 45)],
        fill=(249, 249, 249), outline=(224, 224, 224), width=1
    )
    draw.rectangle(
        [(right_x + 20, results_y), (right_x + 25, results_y + 45)],
        fill=blue_accent
    )
    draw.text((right_x + 35, results_y + 10), label, fill=gray_dark, font=font_value)
    draw.text((right_x + 500, results_y + 10), value, fill=blue_accent, font=font_label)

    results_y += 55

# Rodapé
footer_text = "Interface limpa • Sem bugs 3D • Cálculos validados • Backend Python"
draw.text((width // 2 - 200, height - 40), footer_text, fill=gray_light, font=font_subtitle)

# Salvar
output_path = 'assets/screenshot.png'
image.save(output_path)
print(f"✅ Screenshot salva em: {output_path}")
print(f"   Tamanho: {os.path.getsize(output_path)} bytes")
