# Borja y el Rescate de Angelina 3D

Videojuego de plataformas 3D instalable como app móvil (**PWA**) para **iPhone, Android y PC**, sin compilación ni dependencias externas.

## Historia y personajes

- **Borja** (tú, con su lata de Coca-Cola y su Marlboro): debe superar **6 mundos en 3D** para rescatar a la princesa **Angelina**.
- **Enemigos**: gente y monstruos con la camiseta del Barça (aunque Borja en el fondo sea del Barça, no aguanta cómo juega el equipo de Hansi Flick):
  1. **Nivel 1 · Elecciones** → Noche electoral: Borja está desconcertado y acaba apoyando a **BOX** (partido verde, que no son muy buenos).
  2. **Nivel 2 · Pradera del Reino** → Borja se da cuenta del fallo con **BOX** y se cambia al **PESOE** (color rojo). Jefe: **Lluis** (líder de BOX y aficionado al golf, 2 vidas).
  3. **Nivel 3 · Terraza y Estanco** → Latas de Coca-Cola (turbo de velocidad y salto) y ambiente de terraza con Marlboro.
  4. **Nivel 4 · Cañón de Lava** → Jefe: **Andrés** (2 vidas).
  5. **Nivel 5 · Estadio de Flick** → Campo de fútbol nocturno lleno de rivales del Barça y líneas de fuera de juego.
  6. **Nivel 6 · Castillo de Flick** → Jefe final: **Hansi Flick** (3 vidas), que custodia la torre de **Angelina**.
- **Sobres de dinero (`✉️`)**: recógelos por los niveles y toca `🛒` para mejorar la velocidad, el salto, el impulso y las vidas de Borja. ¡Evita las **latas azules de Pepsi**, que le quitan 2 sobres!
- **Humor juguetón**: Borja suelta chistes picantes durante la partida (y puedes pedirle otro cuando quieras con `💬`).

## Probar en local (PC y móvil por Wi-Fi)

```powershell
cd C:\Users\andresmartinez\Documents\GitHub\RescatePrincesa
npm run dev
```

1. En el PC abre `http://localhost:8080`.
2. En **iPhone o Android** (conectados al mismo Wi-Fi), abre la dirección `Móvil: http://TU_IP:8080` que aparece en la consola.
3. Para instalarlo como app a pantalla completa:
   - **iPhone (Safari)**: botón *Compartir* → *Añadir a pantalla de inicio*.
   - **Android (Chrome)**: menú `⋮` → *Instalar aplicación* o *Añadir a pantalla de inicio*.

## Publicar gratis en Internet

Al ser HTML, CSS y JavaScript nativos, puedes subir esta carpeta directamente a **GitHub Pages** o **Cloudflare Pages** (sin paso de compilación) para tener un enlace HTTPS permanente.
