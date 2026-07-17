# NightLab (AI Night)

18+ AI video studio — landing & site shell.

**Production:** https://night.ai-super-app.ru  

**GitHub:** https://github.com/maikalpandas-lgtm/ai-night-lab  

Related ecosystem: [AI Super App](https://ai-super-app.ru)

## Local

```bash
npm start
# → http://localhost:3099
```

## Deploy

Uses wildcard `*.ai-super-app.ru` → `/var/www/build-published/night/`

```bash
./deploy.sh
# or:
rsync -avz --delete public/ appuser@SERVER:/var/www/build-published/night/
```

## Status

Phase 0 / landing only. Age gate, waitlist (localStorage), draft legal pages.  
Generation pipeline not included yet.
