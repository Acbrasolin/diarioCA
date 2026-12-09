# Diário CA

Portal escolar do Colégio de Aplicação composto por:
- **Protótipo Web Estático** na raiz (`index.html`, `styles.css`, `app.js`).
- **Back-end API (Laravel + Sanctum)** na raiz (`app/`, `routes/api.php`, `database/`).
- **Aplicativo Mobile (React Native + Expo + TypeScript)** em [`mobile/`](mobile/).

---

## 1. Protótipo Web (estático)

Abra `index.html` diretamente no navegador (não requer servidor ou dependências).

---

## 2. Back-end Laravel (API)

### Pré-requisitos
- PHP `^8.3`
- Composer
- SQLite (padrão em `.env.example`) ou MySQL/PostgreSQL

### Instalação e execução

```bash
composer install
cp .env.example .env   # no PowerShell: Copy-Item .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve --host=0.0.0.0 --port=8000
```

> Usar `--host=0.0.0.0` permite que dispositivos físicos na mesma rede Wi-Fi e emuladores acessem a API.

### Credenciais de demonstração (geradas pelo `DatabaseSeeder`)
- **Aluna:** `sophia.lima@etec.sp.gov.br` / `123456`
- **Coordenação:** `coordenacao@etec.sp.gov.br` / `123456`

### Testes da API

```bash
php artisan test
```

---

## 3. Aplicativo Mobile (`/mobile`)

### Pré-requisitos
- Node.js `>= 20` e `npm`
- **Expo Go** instalado no celular físico (Android/iOS) **ou** Android Studio (emulador) / Xcode (simulador iOS no macOS)

### Instalação e configuração do `.env`

```bash
cd mobile
npm install
cp .env.example .env   # no PowerShell: Copy-Item .env.example .env
```

Edite `mobile/.env` ajustando `EXPO_PUBLIC_API_URL` conforme onde você vai rodar o app:
- **Emulador Android:** `http://10.0.2.2:8000/api`
- **Simulador iOS ou Web:** `http://localhost:8000/api`
- **Dispositivo físico (Expo Go na mesma rede Wi-Fi):** `http://SEU_IP_LOCAL:8000/api`

### Rodando o aplicativo

```bash
cd mobile
npx expo start
```

- Pressione `a` para abrir no emulador Android, `i` no simulador iOS, `w` no navegador, ou escaneie o QR Code com o aplicativo **Expo Go**.

### Gerando build (APK / AAB / IPA)

Com o [EAS CLI](https://docs.expo.dev/build/introduction/) instalado e autenticado:

```bash
npm install -g eas-cli
cd mobile
eas build --platform android --profile preview
```

Para produção na Play Store / App Store:

```bash
eas build --platform all --profile production
```
