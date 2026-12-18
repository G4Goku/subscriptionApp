# Client

React front end of the Netflix clone. Setup, architecture and the Stripe flow are described in the [root README](../README.md).

```bash
cp .env.example .env   # REACT_APP_BASE_URL points at the API
npm install
npm start              # http://localhost:3000
CI=true npm test       # route guard tests
npm run build          # production build in build/
```
