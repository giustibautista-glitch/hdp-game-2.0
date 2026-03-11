# 🎴 HDP — Cartas Sin Piedad

Juego de cartas multijugador en tiempo real, inspirado en Cards Against Humanity. Funciona en celulares, tablets y computadoras.

## Características

- 🎮 Salas privadas con código de 5 letras
- 👥 Múltiples jugadores en tiempo real
- ⚖ Sistema de juez rotativo
- ⏱ Temporizadores automáticos (40s jugadores, 30s juez)
- 😂 Reacciones a cartas con emojis
- 💬 Chat de sala en tiempo real
- 📜 Historial de rondas
- 🎲 Carta random (1 uso por partida)
- 🃏 Cartas dobles (pick: 2)
- 📈 Modo remontada (carta extra si vas 3 pts atrás)
- 📱 Mobile-first, responsive

---

## Instalación local

### 1. Instalar dependencias del servidor

```bash
npm install
```

### 2. Instalar dependencias del cliente

```bash
cd client
npm install
cd ..
```

### 3. Ejecutar en desarrollo

**Terminal 1 — Backend:**
```bash
node server/server.js
```

**Terminal 2 — Frontend:**
```bash
cd client
npm run dev
```

Abre `http://localhost:5173` en el navegador.

---

## Build para producción

```bash
cd client
npm run build
cd ..
```

El backend sirve los archivos estáticos desde `client/dist`.

Ejecutar en producción:
```bash
node server/server.js
```

---

## Variables de entorno

Crea un archivo `.env` en la raíz (opcional):

```
PORT=3001
```

Para el cliente, crea `client/.env`:

```
VITE_SERVER_URL=https://tu-backend.onrender.com
```

---

## Deploy en Render

1. Crea una cuenta en [render.com](https://render.com)
2. Nuevo **Web Service** → conecta tu repo de GitHub
3. Configuración:
   - **Build Command:** `npm install && cd client && npm install && npm run build`
   - **Start Command:** `node server/server.js`
   - **Environment:** Node
4. Agrega variables de entorno si necesitas
5. Deploy automático en cada push

---

## Deploy en Railway

1. Instala Railway CLI: `npm install -g @railway/cli`
2. `railway login`
3. `railway init`
4. `railway up`
5. Configura el dominio en el dashboard

---

## Deploy en Vercel (solo frontend)

Si quieres separar frontend y backend:

**Backend en Render/Railway**, luego:

1. `cd client`
2. Agrega en `client/.env`: `VITE_SERVER_URL=https://tu-backend.com`
3. `npm run build`
4. Deploy en Vercel con la carpeta `client/dist`

---

## Estructura del proyecto

```
game-hdp/
├── package.json          # Dependencias del servidor
├── server/
│   ├── server.js         # Express + Socket.io
│   ├── socket.js         # Eventos Socket.io
│   ├── rooms.js          # Gestión de salas
│   └── gameLogic.js      # Lógica del juego
├── data/
│   ├── blackCards.json   # Cartas negras (30)
│   └── whiteCards.json   # Cartas blancas (60)
└── client/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── hooks/
        │   └── useSocket.js
        └── pages/
            ├── Home.jsx    # Pantalla inicial
            ├── Lobby.jsx   # Sala de espera
            └── Game.jsx    # Pantalla de juego
```

---

## Reglas del juego

- Un jugador es elegido como **juez** cada ronda
- Se muestra una **carta negra** con una frase incompleta
- Los demás jugadores eligen **cartas blancas** de su mano
- El juez elige la combinación más graciosa
- El ganador de la ronda recibe **1 punto**
- Gana quien llegue primero a **6 puntos**
- Si se llegan a **30 rondas** sin ganador, gana quien tenga más puntos

---

## Personalizar cartas

Edita los archivos en `/data/`:

- `blackCards.json` — frases con `____` para completar. Usa `"pick": 2` para requerir 2 cartas.
- `whiteCards.json` — respuestas graciosas

---

¡Que gane el más desvergonzado! 🎴
