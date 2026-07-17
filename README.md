# NightLab (AI Night)

18+ AI video studio — landing & site shell.

**Production:** https://night.ai-super-app.ru  

Related ecosystem: [AI Super App](https://ai-super-app.ru)

## Local

```bash
npm start
# → http://localhost:3099
```

## Deploy

```bash
rsync -avz --delete public/ appuser@SERVER:/opt/ai-night-lab-web/
# nginx: night.ai-super-app.ru → /opt/ai-night-lab-web
```

## Status

Phase 0 / landing only. Generation pipeline not included yet.
