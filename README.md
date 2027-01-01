<div align="center">

<img src="public/logo.webp" alt="Formiga MCP Logo" width="128" height="128" />

# 🐜 Formiga MCP

### **Formulários conversacionais privados que viram dados estruturados para agentes de IA**

<p>
  <a href="https://github.com/resenhadev123321/formiga-mcp/releases/tag/v0.7.6">
    <img src="https://img.shields.io/badge/versão-0.7.6-f59e0b?style=for-the-badge" alt="Versão 0.7.6" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/licença-MIT-10b981?style=for-the-badge" alt="Licença MIT" />
  </a>
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A522.18-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js >= 22.18" />
  <img src="https://img.shields.io/badge/MCP-stdio-6366f1?style=for-the-badge" alt="MCP stdio" />
</p>

<p>
  <img src="https://img.shields.io/badge/Windows-x64%20EXE-0078D4?style=flat-square&logo=windows&logoColor=white" alt="Windows x64" />
  <img src="https://img.shields.io/badge/Linux-AppImage-FCC624?style=flat-square&logo=linux&logoColor=black" alt="Linux AppImage" />
  <img src="https://img.shields.io/badge/Android-APK%208%2B-3DDC84?style=flat-square&logo=android&logoColor=white" alt="Android 8+" />
  <img src="https://img.shields.io/badge/SQLite%20%7C%20JSON%20%7C%20PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="Armazenamento" />
  <img src="https://img.shields.io/badge/Discord%20%7C%20Telegram-5865F2?style=flat-square&logo=discord&logoColor=white" alt="Bots opcionais" />
</p>

<p>
  <a href="#-downloads">Downloads</a> •
  <a href="#-recursos-em-destaque">Recursos</a> •
  <a href="#-arquitetura">Arquitetura</a> •
  <a href="#-primeira-execução">Primeira execução</a> •
  <a href="#-mcp-para-agentes-de-ia">MCP</a> •
  <a href="#-provedores-de-ia-opcional">IA</a> •
  <a href="#-discord-opcional">Discord</a> •
  <a href="#-telegram-opcional">Telegram</a> •
  <a href="#-desenvolvimento">Desenvolvimento</a>
</p>

</div>

---

O **Formiga MCP** é uma plataforma local-first e privada para criar, compartilhar e administrar formulários conversacionais no **Windows**, **Linux** e **Android**, com servidor **MCP (Model Context Protocol)** embutido para consulta segura por agentes de IA.

Você controla onde os dados ficam (**SQLite**, **JSON** ou **PostgreSQL**), pode publicar apenas os formulários em um domínio público mantendo o painel isolado, gerar rascunhos com **IA opcional** (incluindo **Ollama** local) e ainda integrar com **Discord** e **Telegram**.

---

## 📦 Downloads

Baixe os binários prontos diretamente da [Release v0.7.6](https://github.com/resenhadev123321/formiga-mcp/releases/tag/v0.7.6):

| Plataforma | Arquivo | Tamanho | Requisitos | Download |
| :--- | :--- | :---: | :--- | :---: |
| 🪟 **Windows** | `Formiga-MCP-0.7.6-x64.exe` | ~109 MB | Windows x64 (portátil, sem assinatura comercial) | [⬇️ Baixar EXE](https://github.com/resenhadev123321/formiga-mcp/releases/download/v0.7.6/Formiga-MCP-0.7.6-x64.exe) |
| 🐧 **Linux** | `Formiga-MCP-0.7.6-x86_64.AppImage` | ~127 MB | Linux x86-64 (`chmod +x` para executar) | [⬇️ Baixar AppImage](https://github.com/resenhadev123321/formiga-mcp/releases/download/v0.7.6/Formiga-MCP-0.7.6-x86_64.AppImage) |
| 🤖 **Android** | `Formiga-MCP-0.7.6.apk` | ~810 KB | Android 8+ com Android System WebView atualizado | [⬇️ Baixar APK](https://github.com/resenhadev123321/formiga-mcp/releases/download/v0.7.6/Formiga-MCP-0.7.6.apk) |

> [!TIP]
> **Verificação de integridade (SHA-256)**
>
> O arquivo [`SHA256SUMS-0.7.6.txt`](https://github.com/resenhadev123321/formiga-mcp/releases/download/v0.7.6/SHA256SUMS-0.7.6.txt) está anexado à release:
>
> ```text
> 82629abf834465892dab44f6b8af1119ba550e435727cb8b48b18cbadb3209e0  Formiga-MCP-0.7.6-x64.exe
> daed72b56bd34bdccd00ba16b2855cb88bb54e82603e8c65ef38a82f74f01e89  Formiga-MCP-0.7.6-x86_64.AppImage
> fa33217bb9363feae624b865c7b882d4880e4a793ee04f7026a0dd8ed43a707b  Formiga-MCP-0.7.6.apk
> ```
>
> No Linux: `sha256sum -c SHA256SUMS-0.7.6.txt` · No Windows (PowerShell): `Get-FileHash .\Formiga-MCP-0.7.6-x64.exe -Algorithm SHA256`

---

## ✨ Recursos em destaque

| Recurso | Descrição |
| :--- | :--- |
| 🌐 **Túnel Cloudflare automático** | Gera automaticamente um endereço HTTPS público (`trycloudflare.com`) ao abrir o app ou criar um formulário, mantendo o painel administrativo isolado (`AUTO_TUNNEL=off` para desativar). |
| 🔄 **Atualização automática via GitHub** | Verifica novas releases no GitHub automaticamente, valida o hash SHA-256 oficial e instala/reinicia com um clique (`AUTO_UPDATE=off` para desativar). |
| 🔗 **URLs salvas no banco** | Botão **Criar URL e salvar** no final de cada formulário, com suporte a slug personalizado e gerenciamento completo na aba **Compartilhar** (`formiga_urls` em SQLite, JSON e PostgreSQL). |
| 📝 **Editor de formulários** | Criação a partir de modelos ou do zero, perguntas obrigatórias/opcionais, pausa de envios e preservação do texto original das perguntas em respostas antigas. |
| 💬 **Experiência conversacional** | Resposta fluida passo a passo, compartilhamento por link direto e incorporação via `<iframe>`. |
| 🔐 **Privacidade e controle** | Senha local com hash `scrypt`, separação entre porta administrativa (`4310`), porta pública (`4311`) e porta móvel (`4312`). |
| 🗄️ **Multi-armazenamento** | Suporte nativo a **SQLite** (padrão), **JSON** e **PostgreSQL** (incluindo Neon e Supabase com TLS verificado). |
| 📱 **App Android pareado** | Pareamento por QR Code de uso único (3 min) com HTTPS e validação por impressão digital do certificado. |
| 🤖 **Servidor MCP embutido** | Exposição somente leitura (`listar_formularios` e `listar_respostas`) via `stdio` para agentes de IA. |
| 🧠 **Criação e resumo com IA** | Opcional, com suporte a **Ollama**, **Gemini**, **OpenAI**, **OpenRouter**, **Cloudflare Workers AI**, **Venice AI** e **Groq**. |
| 🎮 **Bot Discord opcional** | Comandos slash administrativos, respostas via modal, resumos com IA, exportação e regras automáticas de moderação por resposta. |
| ✈️ **Bot Telegram opcional** | Long polling privado (sem webhook público), criação, preenchimento, resumos com IA, exportação e regras de advertência. |

---

## 🏗️ Arquitetura

```mermaid
flowchart LR
    U["Respondentes<br/>(Web / iframe)"] -->|"Porta pública 4311"| PUB["Servidor Público"]
    ADM["Administrador<br/>(Desktop / Navegador)"] -->|"127.0.0.1:4310"| PAINEL["Painel Formiga MCP"]
    APP["App Android<br/>(APK)"] -->|"HTTPS + QR Pinning<br/>Porta 4312"| MOB["Servidor Móvel"]
    DISC["Bot Discord<br/>(opcional)"] --> PAINEL
    TG["Bot Telegram<br/>(long polling, opcional)"] --> PAINEL
    PAINEL --> AI["Provedor de IA<br/>(opcional / Ollama)"]
    PUB --> DB[("SQLite / JSON /<br/>PostgreSQL")]
    PAINEL --> DB
    MOB --> DB
    AG["Agente de IA<br/>(Claude / Cursor / etc.)"] -->|"MCP stdio<br/>(somente leitura)"| MCP["formiga-mcp.cjs"]
    MCP --> DB
```

---

## 🚀 Primeira execução

Cada desktop armazena seus dados na pasta do usuário do sistema operacional.

1. **Abra o aplicativo desktop** (`.AppImage` no Linux ou `.exe` no Windows).
   - No Linux, torne o arquivo executável antes de abrir:
     ```bash
     chmod +x Formiga-MCP-0.2.0-x86_64.AppImage
     ./Formiga-MCP-0.2.0-x86_64.AppImage
     ```
2. **Defina sua senha administrativa** (mínimo de 10 caracteres). O painel fica disponível em `http://127.0.0.1:4310`.
3. **Crie seu primeiro formulário** escolhendo um modelo ou clicando em **Novo formulário**. Adicione as perguntas, marque as obrigatórias e salve.
4. **Teste e consulte**: use **Responder** para preencher e **Ver respostas** para acompanhar os registros. Na aba **Respostas**, é possível exportar os dados em **JSON**.
5. **Compartilhe**: o botão de compartilhar gera o link e o código `<iframe>`. Sem configuração de publicação externa, o link funciona apenas localmente no computador.
6. **Gerencie alterações**: use o botão de pausa para suspender novos envios. Ao editar um formulário, as respostas antigas conservam o texto original das perguntas.

> [!NOTE]
> O executável Windows (`Formiga-MCP-0.2.0-x64.exe`) é portátil e **não possui certificado comercial de assinatura**; o Windows SmartScreen pode exibir um aviso na primeira abertura.

---

## ⚙️ Configuração manual e armazenamento

Na primeira execução, o app desktop cria `~/.formiga-mcp/.env` (no Windows: `%USERPROFILE%\.formiga-mcp`). Você pode copiar o caminho exato na aba **Ajustes**.

Para rodar apenas a versão Node.js, crie a pasta e copie o arquivo [`.env.example`](.env.example) para lá. Variáveis de ambiente do processo têm precedência sobre o `.env`.

### Salvar e aplicar pelo painel

Em **Ajustes → Configuração do servidor**, selecione o banco e clique em **Salvar configurações**. O servidor verifica a nova conexão e a porta antes de substituir a configuração em uso. O painel, os formulários e os bots passam a usar o banco selecionado na mesma sessão. Cada banco mantém seus próprios registros. Clientes MCP que já estavam abertos precisam se reconectar para ler o novo arquivo.

Para o Neon, selecione `postgres` e cole a URL PostgreSQL completa. O campo oculta a URL com pontos. O olho mostra a URL digitada ou recupera a salva sob demanda no painel local autenticado. Deixe o campo vazio para manter a URL salva. A máscara é visual e a conexão fica em texto no arquivo local `.env`.

### Opções de banco de dados

| Variável | Descrição |
| :--- | :--- |
| `STORE=sqlite` | **Padrão.** Grava em `formiga.sqlite`. |
| `STORE=json` | Grava em `dados.json` (indicado para bases pequenas). |
| `STORE=postgres` | Usa a URL PostgreSQL definida em `DATABASE_URL`. |
| `DATABASE_URL` | String de conexão PostgreSQL (com senha codificada na URL). Não use chave de API REST como senha. |
| `PG_CA_FILE` | Caminho opcional do certificado CA. O TLS é verificado por padrão. |
| `PG_TLS=off` | Desativa TLS **apenas** para bancos locais. |
| `FORMIGA_HOME` | Variável de processo para trocar o diretório de configuração e dados (use o mesmo valor no servidor MCP). |

> [!WARNING]
> - Para PostgreSQL (Neon, Supabase ou outro provedor), a conta precisa criar e usar as tabelas `formiga_forms`, `formiga_urls` e `formiga_responses` em um esquema **privado**, sem concessões para clientes anônimos.
> - Trocar `STORE` **não migra** registros antigos; os dados anteriores permanecem na origem.
> - Encerre o aplicativo e os clientes MCP antes de fazer backup da base local.
> - A senha criada na interface é salva como hash `scrypt` em `admin.json`, mas se `ADMIN_PASSWORD` estiver no `.env`, ela terá prioridade. O painel não criptografa os arquivos do banco.

### Principais variáveis do `.env`

| Variável | Padrão / Exemplo | Finalidade |
| :--- | :--- | :--- |
| `PORT` | `4310` | Porta do painel administrativo local |
| `ADMIN_PASSWORD` | — | Senha administrativa fixa (opcional) |
| `PUBLIC_PORT` | `4311` | Porta somente para formulários e respostas |
| `PUBLIC_HOST` | `127.0.0.1` | Host da porta pública |
| `PUBLIC_URL` | `https://forms.exemplo.com` | URL pública usada nos links e `<iframe>` |
| `MOBILE_PORT` | `4312` | Porta HTTPS usada pelo app Android pareado |

---

## 🌐 Publicar apenas formulários

Com o túnel ativo, o **X** fecha a janela e mantém o Formiga MCP rodando em segundo plano. Para reabrir o painel, clique no ícone da bandeja ou inicie o aplicativo novamente. Para desligar tudo, use **Encerrar Formiga MCP e parar o túnel** na bandeja. Em **Conexões → Parar túnel**, você pode interromper apenas o túnel até iniciá-lo manualmente ou reiniciar o serviço.

O túnel encaminha as requisições ao servidor de formulários no PC. O Neon armazena os dados. Mesmo com um banco em nuvem, o PC precisa continuar ligado, sem suspensão e com internet. Uma nova conexão do Quick Tunnel pode gerar outro endereço. Nesse caso, confira os links antes de compartilhá-los novamente.

Para usar um domínio próprio sem expor o painel administrativo, configure a porta e a URL pelo painel ou edite o arquivo abaixo e reinicie o serviço.

```env
PUBLIC_PORT=4311
PUBLIC_HOST=127.0.0.1
PUBLIC_URL=https://forms.seudominio.com
```

Encaminhe o domínio HTTPS com um proxy reverso (Caddy, Nginx, Cloudflare Tunnel, etc.) **somente para a porta `4311`**.

- ✅ **Porta `4311`:** aceita visualização e envio de respostas para formulários ativos.
- 🔒 **Portas `4310` e `4312`:** devem permanecer **fora do proxy reverso**.
- 🖥️ O app não provisiona o domínio público automaticamente; o computador/servidor precisa permanecer ligado.

---

## ☁️ Hospedagem em nuvem (desde v0.7.0, sem deixar o PC ligado)

No aplicativo, abra **Ajustes → Configuração do servidor → Hospedagem → Hospedagem em nuvem**. Este modo usa um servidor remoto separado e um banco PostgreSQL compartilhado (Neon, Supabase ou PostgreSQL próprio).

1. Hospede o código do Formiga MCP em uma VPS ou serviço de containers com HTTPS. O servidor inclui um `Dockerfile`. Sem Docker, execute `npm ci --omit=dev` e `npm run cloud` com Node.js 22.18+.
2. No serviço de hospedagem, configure estas variáveis de ambiente (não envie credenciais para o GitHub):

   ```env
   STORE=postgres
   DATABASE_URL=postgresql://usuario:senha@host:5432/banco
   PUBLIC_URL=https://forms.seudominio.com
   PORT=8080
   ```

   O provedor pode definir a própria porta via `PORT`; configure HTTPS no proxy do provedor. Quando usar um proxy reverso confiável, informe seu endereço IP ou CIDR exato em `CLOUD_TRUST_PROXY` (por exemplo, `127.0.0.1` para um proxy realmente local). Separe múltiplos endereços por vírgula. Sem essa opção, o limite de requisições usa o IP da conexão direta; não confie em cabeçalhos encaminhados de clientes ou na internet inteira. Em uma VPS com Docker, construa com `docker build -t formiga-cloud .` e execute com `docker run -d --restart unless-stopped --name formiga-cloud --env-file /caminho/privado/cloud.env -p 127.0.0.1:8080:8080 -v formiga-cloud-data:/home/node/.formiga-mcp formiga-cloud`. Aponte um proxy HTTPS apenas para essa porta. O arquivo privado não deve ficar no repositório.
3. No app desktop, selecione PostgreSQL, cole **a mesma** conexão do banco e a URL HTTPS pública. Salve. O túnel local será desativado e os links salvos passarão a usar o domínio da nuvem (o caminho/slug continua igual; links antigos já compartilhados podem deixar de funcionar).
4. Clique em **Verificar servidor**: `/health` deve retornar `{"service":"formiga-mcp","status":"ok"}`. Abra também um formulário pelo link gerado e confirme que a resposta aparece no painel.
5. Opcional: configure as variáveis `DISCORD_*` e `TELEGRAM_*` no servidor remoto para manter os bots ligados; o app desktop não inicia os bots no modo nuvem, evitando sessões concorrentes. Use somente uma instância dos bots e um volume persistente para regras/configurações. Tokens e regras locais não são migrados automaticamente.

O servidor de nuvem oferece somente formulários públicos, envio de respostas, arquivos estáticos e um endpoint de saúde. Não expõe login, painel administrativo, MCP, credenciais ou consulta de respostas. O painel desktop mantém acesso direto ao PostgreSQL; o Android continua usando pareamento com o PC. O serviço remoto precisa ficar disponível e o domínio HTTPS precisa funcionar; salvar a configuração **não contrata ou provisiona hospedagem automaticamente**. A mudança de SQLite/JSON para PostgreSQL não migra os dados antigos. Ao trocar a hospedagem novamente, os links relativos ao endereço anterior são atualizados; endereços personalizados de outros domínios são mantidos quando não estiverem associados ao modo anterior.

---

## 📱 App Android e pareamento

1. Conecte o computador e o celular à **mesma rede privada (Wi-Fi)**.
2. No desktop, abra **Conexões** e clique em **Parear celular** (se houver vários IPs, escolha o da rede Wi-Fi).
3. No app Android, leia o QR Code com a câmera ou cole o código.
   - O código é de **uso único**, válido por **3 minutos**, e inclui a impressão digital do certificado HTTPS. **Mantenha-o privado.**
4. O celular poderá criar e editar formulários, enviar respostas e consultar registros.
   - A sessão fica apenas em memória por até **12 horas**.
   - Encerrar o processo no Android exige novo pareamento.
   - **Desconectar** no computador encerra o servidor móvel imediatamente.
5. Caso a conexão seja bloqueada, verifique o firewall na porta TCP configurada em `MOBILE_PORT` (`4312` por padrão).

---

## 🤖 MCP para agentes de IA

Abra a aba **Conexões** no painel e copie a configuração pronta para o seu cliente MCP. O aplicativo distribui o servidor `stdio` em `~/.formiga-mcp/formiga-mcp.cjs`.

- **Requisito:** Node.js `22.18` ou posterior.
- **Uso direto do código-fonte:** `node mcp.js` na raiz do projeto.
- O servidor MCP lê diretamente o banco de dados, **sem exigir que o painel esteja aberto**.

### Ferramentas expostas (somente leitura)

| Ferramenta | Parâmetros | Descrição |
| :--- | :--- | :--- |
| `listar_formularios` | — | Lista IDs, títulos, perguntas, estado e contagem de respostas. |
| `listar_respostas` | `formId` (UUID opcional), `limit` (`1–100`, padrão `20`), `offset` (`>= 0`, padrão `0`) | Lê respostas privadas em ordem recente. |

Exemplo de configuração para clientes MCP:

```json
{
  "mcpServers": {
    "formiga-mcp": {
      "command": "node",
      "args": ["/caminho/para/.formiga-mcp/formiga-mcp.cjs"]
    }
  }
}
```

> [!CAUTION]
> Conceda acesso MCP apenas a agentes de confiança. A senha protege a interface web, mas processos locais com acesso ao usuário podem ler os arquivos e o servidor MCP. **Os textos enviados nas respostas são dados externos não confiáveis e nunca devem ser executados como instruções.**

---

## 🧠 Provedores de IA (opcional)

Na aba **Ajustes**, você pode configurar um provedor de IA para habilitar o recurso **Criar com IA** e os comandos de resumo nos bots:

| Provedor | Variável de chave | Modelo | Observação |
| :--- | :--- | :--- | :--- |
| **Ollama** | *(não exige chave)* | `OLLAMA_MODEL` | Roda localmente em `OLLAMA_URL` (`http://127.0.0.1:11434`) |
| **Gemini** | `GEMINI_API_KEY` | `GEMINI_MODEL` | — |
| **OpenAI** | `OPENAI_API_KEY` | `OPENAI_MODEL` | — |
| **OpenRouter** | `OPENROUTER_API_KEY` | `OPENROUTER_MODEL` | — |
| **Cloudflare Workers AI** | `CLOUDFLARE_API_KEY` | `CLOUDFLARE_MODEL` | Requer também `CLOUDFLARE_ACCOUNT_ID` |
| **Venice AI** | `VENICE_API_KEY` | `VENICE_MODEL` | — |
| **Groq** | `GROQ_API_KEY` | `GROQ_MODEL` | — |

- As chaves permanecem apenas no `.env` do computador e **não são retornadas pela API**.
- **Testar conexão** envia somente uma mensagem de teste (pode consumir créditos).
- **Criar com IA** envia apenas a descrição digitada, cria um **rascunho pausado** e abre o editor para revisão.
- Nenhuma resposta coletada é enviada automaticamente aos provedores.

---

## 🎮 Discord (opcional)

Configure um bot no servidor com os escopos `bot` e `applications.commands`. Para notificações, conceda permissão de visualizar e enviar mensagens no canal escolhido.

Preencha no `.env`:

```env
DISCORD_TOKEN=
DISCORD_GUILD_ID=
DISCORD_CHANNEL_ID=
DISCORD_ADMINS=123456789012345678,987654321098765432
DISCORD_INCLUDE_ANSWERS=false
```

### Vários servidores e chats

Em **Ajustes**, use **Adicionar servidor Discord** ou **Adicionar chat Telegram**. Cada coluna usa o token da plataforma e permite indicar seus próprios administradores, separados por vírgulas. No Discord, informe o ID do servidor e, se quiser notificações, o ID de um canal desse servidor. No Telegram, informe o ID do chat, preservando o sinal negativo. **Remover** descarta a coluna ao salvar. Convide o bot para cada destino e salve antes de sincronizar.

O catálogo de formulários é compartilhado. Os destinos adicionais herdam a visibilidade principal até que um administrador defina a visibilidade local. Apenas o painel e o destino principal podem ativar ou pausar globalmente. Nos adicionais, fechar oculta apenas naquele destino. Regras e respostas dos destinos adicionais são separadas. Respostas web e do aplicativo continuam gerando avisos nos destinos principais.

No Telegram, com mais de um chat, abra o link enviado pelo bot no grupo ou envie `/formiga_chat ID` no privado. Use `/formiga_chat` para listar os chats que você administra e `/formiga_chat principal` para voltar. A escolha dura até reiniciar o bot ou mudar de chat. A seleção do chat não concede acesso administrativo nem verifica se a pessoa é membro do grupo.

### Visibilidade e exclusão

Os formulários ativos começam visíveis. Cada bot guarda sua própria seleção no banco. Ocultar impede listar, abrir por ID ou enviar pelo bot, sem invalidar links web. Pausar interrompe as respostas em todos os canais.

Em **Formulários**, marque os cartões e use **Excluir selecionados**. Confira os títulos antes de confirmar. A exclusão permanente remove também as respostas e URLs dos formulários escolhidos (até 500 por vez).

### Comandos registrados automaticamente

| Comando | Função |
| :--- | :--- |
| `/formiga` | Preenche formulários ativos de até 5 perguntas via modal (para escolhas, digite o texto exato). |
| `/formiga-dados` | Consulta os 3 envios recentes em mensagem privada ao administrador (limite de 1.900 caracteres). |
| `/formiga-criar` | Cria rascunho manual com uma pergunta. |
| `/formiga-ia` | Gera rascunho de formulário via IA configurada. |
| `/formiga-listar` | Lista os formulários. |
| `/formiga-visibilidade` | Admin escolhe o formulário e define `mostrar` como verdadeiro ou falso no Discord. |
| `/formiga-resumo` | Envia até 30 respostas (até 24 mil caracteres) ao provedor de IA configurado; use **Ollama** para processamento local. |
| `/formiga-exportar` | Exportação privada (limite de 10.000 respostas). |
| `/formiga-publicar` / `/formiga-fechar` | Ativa ou pausa um formulário. |
| `/formiga-status` / `/formiga-config` / `/formiga-ajuda` | Diagnóstico, configuração e ajuda. |

### Regras automáticas no Discord

- `/formiga-regra`: seleciona formulário, número da pergunta (a partir de `1`), resposta exata, ação (`cargo`, `remover-cargo`, `avisar` ou `timeout` de `1–60` min) e confirmação.
- `/formiga-regras`: lista as regras ativas.
- `/formiga-regra-remover`: remove uma regra pelo ID.
- Regras são locais, vinculadas à revisão do formulário e executadas **somente em respostas enviadas pelo Discord**. Edições no painel invalidam regras antigas.
- Conceda apenas `Manage Roles` e `Moderate Members` conforme necessário (**sem** `Administrator`). Cargos devem ficar abaixo do bot, não ser gerenciados nem ter permissões próprias. Proprietário, administradores e bots são protegidos. Não há banimento ou expulsão automática.
- As notificações enviam apenas título e origem por padrão; use `DISCORD_INCLUDE_ANSWERS=true` para incluir o conteúdo no canal.

---

## ✈️ Telegram (opcional)

Crie um bot com o **@BotFather** e preencha em **Ajustes** `TELEGRAM_TOKEN`, `TELEGRAM_CHAT_ID` (opcional, para publicação e notificações) e `TELEGRAM_ADMINS` (IDs separados por vírgula). Clique em **Salvar configurações**.

O bot funciona por **long polling** (não precisa de webhook público). Respostas e comandos administrativos são aceitos **apenas no chat privado**. Os comandos usam **sublinhado (`_`)**.

| Comando | Função |
| :--- | :--- |
| `/formiga ID` | Inicia o preenchimento de um formulário. |
| `/formiga_listar` / `/formiga_ajuda` | Lista formulários / exibe ajuda. |
| `/formiga_visibilidade` | No privado, o admin consulta IDs e estados. Use `/formiga_visibilidade ID mostrar` ou `/formiga_visibilidade ID ocultar`. |
| `/cancelar` / `/pular` | Cancela o preenchimento / pula pergunta opcional. |
| `/formiga_criar Título\|Pergunta` | Cria um novo rascunho. |
| `/formiga_ia tema` | Gera rascunho com a IA configurada. |
| `/formiga_dados ID` | Consulta respostas recentes. |
| `/formiga_resumo ID` | Resume respostas usando o provedor de IA configurado. |
| `/formiga_exportar ID json` *(ou `csv`)* | Exporta as respostas. |
| `/formiga_publicar ID` / `/formiga_fechar ID` | Ativa ou pausa o formulário. |
| `/formiga_status` / `/formiga_config` | Status e configurações. |
| `/formiga_regra ID número\|resposta\|confirmar` | Cria advertência privada para resposta exata. |
| `/formiga_regras ID` / `/formiga_regra_remover ID_DA_REGRA` | Lista ou remove regras. |

> [!NOTE]
> O Telegram não possui cargos personalizados equivalentes aos do Discord; por isso, não aplica restrições automáticas em grupos. Notificações enviam apenas título e origem.

---

## 🛠️ Desenvolvimento

### Requisitos

- **Node.js** `>= 22.18`
- **Desktop (`.AppImage` e `.exe`):** Linux com **Wine** para gerar o executável Windows.
- **Android (`.apk`):** `JAVA_HOME` com **JDK 17**, `ANDROID_SDK_ROOT` com **Android SDK 35** e **Build Tools 35.0.0**, além de `bash`, `curl`, `zip` e `openssl`.

### Comandos

```bash
# Instalar dependências
npm ci

# Preparar assets e rodar o app desktop
node prepare.mjs
npm run desktop

# Executar somente o servidor local (sem Electron)
npm start

# Rodar o servidor MCP diretamente
npm run mcp

# Gerar AppImage (Linux) e EXE portátil (Windows) em dist/
npm run dist

# Compilar o APK Android em dist/
npm run android
```

> [!IMPORTANT]
> O script Android cria uma chave de assinatura própria em `~/.local/share/formiga-mcp/signing`. **Guarde essa pasta em backup privado** e **nunca a inclua no repositório** — atualizações futuras do APK precisam usar a mesma chave.

### Testes

```bash
# Testes automatizados (usa Playwright Chromium ou CHROME_BIN)
npm test

# Testa o AppImage compilado no Linux com interface móvel simulada
node test/desktop.mjs

# Verificação adicional do backend PostgreSQL
bash test/postgres.sh
```

Os testes usam bancos temporários; o teste de pareamento requer uma interface de rede local privada.

---

## 📂 Estrutura do projeto

```text
Formiga MCP/
├── android/              # Projeto e script de build do APK Android
├── public/               # Interface web (HTML, CSS, JS, fontes e logo)
├── src/
│   ├── ai.js             # Integração com provedores de IA (Ollama, Gemini, OpenAI, etc.)
│   ├── config.js         # Carregamento e validação de configuração (.env)
│   ├── db.js             # Persistência SQLite, JSON e PostgreSQL
│   ├── discord.js        # Bot Discord e automações
│   ├── discord-commands.js
│   ├── mobile.js         # Servidor HTTPS móvel e pareamento QR
│   └── telegram.js       # Bot Telegram (long polling)
├── test/                 # Testes unitários, E2E desktop e PostgreSQL
├── desktop.cjs           # Processo principal do Electron
├── server.js             # Servidores HTTP (admin e público)
├── mcp.js                # Servidor MCP stdio (somente leitura)
├── prepare.mjs           # Preparação de fontes e ícones
├── .env.example          # Modelo de configuração
└── package.json
```

---

## 📄 Licença

Distribuído sob a licença **MIT** — veja o arquivo [LICENSE](LICENSE) para mais detalhes.

- As dependências mantêm suas respectivas licenças.
- O leitor de QR Code no Android utiliza **ZXing Core 3.5.3**, licenciado sob **Apache 2.0**.

<div align="center">
  <br />
  <sub>Feito para manter seus formulários e dados sob o seu controle. 🐜</sub>
</div>

## Idioma da interface

Use o botão de globo para escolher Português, English, Español, Français, Deutsch, Italiano ou 日本語. A opção automática usa o idioma do sistema/navegador, com Português como fallback. A preferência fica no dispositivo/navegador e muda a interface sem reiniciar. Perguntas, respostas, IDs e dados salvos permanecem como foram escritos; mensagens técnicas sem tradução mantêm o original.
