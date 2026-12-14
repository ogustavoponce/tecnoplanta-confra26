# 🏆 Os Melhores do Ano — votação anônima

Site de votação para a confra, com painel só para a supervisão.

- **`index.html`**: página de votação, para quem vota (funciona no celular)
- **`painel.html`**: painel da Jordana, protegido por senha, com resultado ao vivo, **PDF do resultado** e **folha de códigos para imprimir**
- **`apps-script/Code.gs`**: o "servidor", que guarda os votos numa planilha Google da Jordana

## Como funciona o "1 voto por pessoa" sem perder o anonimato

O site gera **códigos de uso único** (ex.: `K7P-Q2M`). A Jordana imprime os códigos pelo painel, recorta e **cada pessoa sorteia um papelzinho**, então ninguém sabe qual código é de quem.
Cada código vota **uma vez só**. A planilha guarda os votos **sem código, sem horário, sem IP e sem e-mail**.

> Por que não IP ou IMEI? Nenhum site consegue ler o IMEI do celular. E todo mundo no Wi-Fi da empresa sai com o mesmo IP, então barrar por IP deixaria só uma pessoa votar.

---

## Passo 1: o servidor (Google Apps Script), uns 5 minutos, no computador

1. Logada na conta Google da **Jordana**, abra **https://script.google.com** e clique em **Novo projeto**.
2. Apague o que estiver lá e cole todo o conteúdo de `apps-script/Code.gs`.
3. No topo do código, troque **`SENHA_PAINEL`** (mínimo 6 caracteres) e ajuste **`QTD_CODIGOS`** (nº de pessoas + uns de sobra).
4. Selecione a função **`configurar`** e clique em **▶ Executar**.
   Na autorização: *Revisar permissões → escolher a conta → Avançado → Acessar projeto (não seguro) → Permitir*. (É o próprio script dela, é normal o aviso.)
5. Clique em **Implantar → Nova implantação** → engrenagem ⚙️ → **App da Web**:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
   - **Implantar** e **copie a URL** (termina em `/exec`).

## Passo 2: o site (GitHub Pages)

1. Abra `js/config.js` e cole a URL em `API_URL: '...'`.
2. Abra `js/categorias.js` e **preencha `ENCARREGADOS`** (categoria "Quem tem o melhor colaborador"). Ajuste nomes se precisar.
3. No GitHub: **New repository**, envie todos os arquivos desta pasta (*Add file → Upload files*; pode arrastar a pasta inteira).
4. **Settings → Pages → Branch: `main` / `(root)` → Save.** Em 1–2 minutos o site fica em
   `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`

| Link | Para quem |
|---|---|
| `.../` (index) | mandar no grupo, para votar |
| `.../painel.html` | só a Jordana (pede a senha) |

## Passo 3: na confra

1. **Antes:** no painel, *🎟️ Imprimir códigos* → recortar → cada um sorteia o seu.
2. **Na hora do resultado:** *Encerrar votação* → *📄 Gerar PDF do resultado* → na janela de impressão escolher **"Salvar como PDF"**.
   O PDF traz uma 1ª página com todos os vencedores (para anunciar) e depois o ranking completo.

---

### Dúvidas rápidas
- **Testar antes de configurar?** Com `API_URL` vazia, o site roda em *modo demonstração* (códigos `DEMO01`–`DEMO05`, senha do painel `demo`). Nada é salvo de verdade.
- **Precisa de mais códigos?** Aumente `QTD_CODIGOS` e rode `configurar` de novo. Os antigos continuam valendo.
- **Mudou o `Code.gs` depois de implantar?** *Implantar → Gerenciar implantações → ✏️ → Versão: Nova versão → Implantar* (a URL continua a mesma).
- **Os votos ficam onde?** Na planilha "Os Melhores do Ano - VOTOS" no Drive da Jordana. Não compartilhe.
- O painel fica num endereço público, mas **sem a senha não mostra nada**: a senha é conferida no servidor.
