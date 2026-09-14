src/
├── app/ # APENAS ROTAS E TELAS
│ ├── \_layout.tsx
│ ├── index.tsx # Tela Home
│ └── day/
│ └── [date].tsx # Tela do Dia
│
├── styles/ # NOVO: Pasta dedicada para estilos de telas
│ ├── home.styles.ts # Estilos da Home
│ └── day.styles.ts # Estilos da Tela do Dia
│
├── components/ # Componentes modulares
│ └── Header/
│ ├── Header.tsx
│ └── Header.styles.ts # Estilos específicos de componentes podem ficar aqui
...

TECHS
React native
Expo
Expo Application Services
