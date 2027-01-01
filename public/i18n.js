/* Local UI dictionary; never send form content to translation services. */
(()=>{
const codes=['pt','en','es','fr','de','it','ja'];
const rows=`Resposta inválida do servidor.|Invalid server response.|Respuesta inválida del servidor.|Réponse serveur invalide.|Ungültige Serverantwort.|Risposta del server non valida.|無効なサーバー応答です。
Tempo esgotado ao conectar ao servidor.|Server connection timed out.|Tiempo de conexión agotado.|Délai de connexion dépassé.|Zeitüberschreitung der Serververbindung.|Connessione al server scaduta.|サーバー接続がタイムアウトしました。
Túnel Cloudflare não conectado.|Cloudflare tunnel not connected.|Túnel Cloudflare no conectado.|Tunnel Cloudflare non connecté.|Cloudflare-Tunnel nicht verbunden.|Tunnel Cloudflare non connesso.|Cloudflare トンネルが接続されていません。
Pareamento cancelado.|Pairing canceled.|Vinculación cancelada.|Association annulée.|Kopplung abgebrochen.|Associazione annullata.|ペアリングがキャンセルされました。
Banco em atualização. Tente novamente.|Database is changing. Try again.|Actualizando base de datos. Inténtalo de nuevo.|Mise à jour de la base. Réessayez.|Datenbank wird gewechselt. Erneut versuchen.|Database in aggiornamento. Riprova.|データベースを切り替えています。再試行してください。
Gerenciado na nuvem|Managed in the cloud|Gestionado en la nube|Géré dans le cloud|In der Cloud verwaltet|Gestito nel cloud|クラウドで管理
Hospedagem|Hosting|Alojamiento|Hébergement|Hosting|Hosting|ホスティング
Modo de hospedagem|Hosting mode|Modo de alojamiento|Mode d’hébergement|Hosting-Modus|Modalità di hosting|ホスティングモード
Automático (configuração atual)|Automatic (current configuration)|Automático (configuración actual)|Automatique (configuration actuelle)|Automatisch (aktuelle Konfiguration)|Automatico (configurazione attuale)|自動（現在の設定）
Hospedagem local|Local hosting|Alojamiento local|Hébergement local|Lokales Hosting|Hosting locale|ローカルホスティング
Túnel Cloudflare|Cloudflare tunnel|Túnel Cloudflare|Tunnel Cloudflare|Cloudflare-Tunnel|Tunnel Cloudflare|Cloudflare トンネル
Domínio próprio / proxy|Custom domain / proxy|Dominio propio / proxy|Domaine personnalisé / proxy|Eigene Domain / Proxy|Dominio personalizzato / proxy|独自ドメイン / プロキシ
Hospedagem em nuvem|Cloud hosting|Alojamiento en la nube|Hébergement cloud|Cloud-Hosting|Hosting cloud|クラウドホスティング
URL pública do servidor|Public server URL|URL pública del servidor|URL publique du serveur|Öffentliche Server-URL|URL pubblico del server|公開サーバーURL
Use este modo para receber respostas mesmo com o PC desligado.|Use this mode to receive responses even when your PC is off.|Usa este modo para recibir respuestas incluso con el PC apagado.|Utilisez ce mode pour recevoir des réponses même si le PC est éteint.|Antworten auch bei ausgeschaltetem PC empfangen.|Ricevi risposte anche quando il PC è spento.|PC の電源が切れていても回答を受け取れます。
1. Hospede o projeto em uma VPS ou plataforma compatível com Node.js/Docker.|1. Host the project on a VPS or Node.js/Docker platform.|1. Aloja el proyecto en un VPS o plataforma Node.js/Docker.|1. Hébergez le projet sur un VPS ou une plateforme Node.js/Docker.|1. Projekt auf einem VPS oder einer Node.js/Docker-Plattform hosten.|1. Ospita il progetto su una VPS o piattaforma Node.js/Docker.|1. VPS または Node.js/Docker 対応環境でプロジェクトをホストします。
2. Configure STORE=postgres, DATABASE_URL com o mesmo banco abaixo e PUBLIC_URL com o domínio HTTPS do servidor.|2. Set STORE=postgres, DATABASE_URL to the same database below and PUBLIC_URL to the server’s HTTPS domain.|2. Configura STORE=postgres, DATABASE_URL con la misma base y PUBLIC_URL con el dominio HTTPS del servidor.|2. Configurez STORE=postgres, DATABASE_URL avec la même base et PUBLIC_URL avec le domaine HTTPS du serveur.|2. STORE=postgres, DATABASE_URL mit derselben Datenbank und PUBLIC_URL mit der HTTPS-Domain setzen.|2. Imposta STORE=postgres, DATABASE_URL sullo stesso database e PUBLIC_URL sul dominio HTTPS del server.|2. STORE=postgres、DATABASE_URL に同じDB、PUBLIC_URL にサーバーの HTTPS ドメインを設定します。
3. Use o Dockerfile do projeto ou o comando abaixo (após npm ci --omit=dev).|3. Use the project Dockerfile or the command below (after npm ci --omit=dev).|3. Usa el Dockerfile o el comando siguiente (tras npm ci --omit=dev).|3. Utilisez le Dockerfile ou la commande ci-dessous (après npm ci --omit=dev).|3. Dockerfile oder folgenden Befehl nutzen (nach npm ci --omit=dev).|3. Usa il Dockerfile o il comando sotto (dopo npm ci --omit=dev).|3. Dockerfile または下のコマンドを使用します（npm ci --omit=dev の後）。
Copiar comando|Copy command|Copiar comando|Copier la commande|Befehl kopieren|Copia comando|コマンドをコピー
Configure os bots no servidor na nuvem, não no PC.|Configure bots on the cloud server, not the PC.|Configura los bots en el servidor en la nube, no en el PC.|Configurez les bots sur le serveur cloud, pas sur le PC.|Bots auf dem Cloud-Server statt auf dem PC konfigurieren.|Configura i bot sul server cloud, non sul PC.|ボットは PC ではなくクラウドサーバーに設定します。
Salvar não cria uma hospedagem automaticamente. O servidor na nuvem precisa estar online.|Saving does not create hosting automatically. The cloud server must be online.|Guardar no crea alojamiento automáticamente. El servidor debe estar en línea.|Enregistrer ne crée pas automatiquement un hébergement. Le serveur cloud doit être en ligne.|Speichern erstellt kein Hosting automatisch. Der Cloud-Server muss online sein.|Salvare non crea automaticamente un hosting. Il server cloud deve essere online.|保存しても自動でホスティングは作成されません。クラウドサーバーを起動してください。
Verificar servidor|Check server|Verificar servidor|Vérifier le serveur|Server prüfen|Verifica server|サーバーを確認
Os formulários dependem do servidor na nuvem, não do PC. Verifique se o servidor está online.|Forms depend on the cloud server, not your PC. Check if the server is online.|Los formularios dependen del servidor en la nube, no del PC. Comprueba que esté en línea.|Les formulaires dépendent du serveur cloud, pas du PC. Vérifiez qu’il est en ligne.|Formulare hängen vom Cloud-Server ab. Prüfen Sie, ob er online ist.|I moduli dipendono dal server cloud, non dal PC. Verifica che sia online.|フォームは PC ではなくクラウドサーバーで動作します。オンラインか確認してください。
A hospedagem em nuvem exige PostgreSQL (Neon ou Supabase).|Cloud hosting requires PostgreSQL (Neon or Supabase).|El alojamiento en la nube requiere PostgreSQL (Neon o Supabase).|L’hébergement cloud nécessite PostgreSQL (Neon ou Supabase).|Cloud-Hosting benötigt PostgreSQL (Neon oder Supabase).|L’hosting cloud richiede PostgreSQL (Neon o Supabase).|クラウドホスティングには PostgreSQL（Neon または Supabase）が必要です。
Informe uma URL HTTPS do servidor na nuvem.|Enter the cloud server HTTPS URL.|Introduce la URL HTTPS del servidor en la nube.|Saisissez l’URL HTTPS du serveur cloud.|HTTPS-URL des Cloud-Servers eingeben.|Inserisci l’URL HTTPS del server cloud.|クラウドサーバーの HTTPS URL を入力してください。
Informe uma URL HTTPS estável do servidor na nuvem, sem caminho.|Enter a stable cloud server HTTPS URL without a path.|Introduce una URL HTTPS estable del servidor, sin ruta.|Saisissez une URL HTTPS stable du serveur, sans chemin.|Stabile HTTPS-URL des Servers ohne Pfad eingeben.|Inserisci un URL HTTPS stabile del server, senza percorso.|パスのない安定したクラウドサーバーの HTTPS URL を入力してください。
Este endereço funciona só no PC. Configure PUBLIC_PORT e PUBLIC_URL no .env para publicar o formulário.|This address only works on your PC. Configure PUBLIC_PORT and PUBLIC_URL in .env to publish the form.|Esta dirección solo funciona en tu PC. Configura PUBLIC_PORT y PUBLIC_URL en .env para publicar.|Cette adresse fonctionne uniquement sur votre PC. Configurez PUBLIC_PORT et PUBLIC_URL dans .env pour publier.|Diese Adresse funktioniert nur auf Ihrem PC. Konfigurieren Sie PUBLIC_PORT und PUBLIC_URL in .env.|Questo indirizzo funziona solo sul PC. Configura PUBLIC_PORT e PUBLIC_URL nel .env.|このアドレスはPC内のみ有効です。公開するには.envのPUBLIC_PORTとPUBLIC_URLを設定してください。
Conectado ao painel via rede local. A sessão dura até 12 horas.|Connected to the dashboard over the local network. Session lasts up to 12 hours.|Conectado al panel por red local. La sesión dura hasta 12 horas.|Connecté au tableau de bord via le réseau local. Session de 12 heures maximum.|Über das lokale Netzwerk verbunden. Sitzung dauert bis zu 12 Stunden.|Connesso tramite rete locale. La sessione dura fino a 12 ore.|ローカルネットワークで接続中。セッションは最大12時間です。
Use a mesma rede Wi-Fi privada. Ao parear, o celular poderá ler respostas e editar formulários. Um novo código encerra o acesso anterior.|Use the same private Wi-Fi network. Pairing lets your phone read responses and edit forms. A new code ends previous access.|Usa la misma red Wi-Fi privada. Al vincular, el móvil podrá leer respuestas y editar formularios. Un código nuevo termina el acceso anterior.|Utilisez le même Wi-Fi privé. Le téléphone associé peut lire les réponses et modifier les formulaires. Un nouveau code révoque l’accès précédent.|Nutzen Sie dasselbe private WLAN. Gekoppelte Handys können Antworten lesen und Formulare bearbeiten. Ein neuer Code beendet den vorherigen Zugriff.|Usa la stessa rete Wi-Fi privata. Il telefono associato può leggere risposte e modificare moduli. Un nuovo codice termina l’accesso precedente.|同じプライベートWi-Fiを使ってください。ペアリングで回答の閲覧とフォーム編集が可能です。新しいコードで以前のアクセスが終了します。
Escaneie em até 3 minutos. Mantenha o código em segredo.|Scan within 3 minutes. Keep the code secret.|Escanea en 3 minutos. Mantén el código en secreto.|Scannez dans les 3 minutes. Gardez le code secret.|Innerhalb von 3 Minuten scannen. Code geheim halten.|Scansiona entro 3 minuti. Mantieni segreto il codice.|3分以内に読み取り、コードは秘密にしてください。
Adicione o servidor ao cliente de IA de sua confiança. As ferramentas listar_formularios e listar_respostas têm acesso de leitura a todos os formulários.|Add the server to an AI client you trust. The listar_formularios and listar_respostas tools have read access to all forms.|Añade el servidor al cliente de IA de confianza. Las herramientas listar_formularios y listar_respostas pueden leer todos los formularios.|Ajoutez le serveur à un client IA de confiance. Les outils listar_formularios et listar_respostas ont accès en lecture à tous les formulaires.|Fügen Sie den Server einem vertrauenswürdigen KI-Client hinzu. listar_formularios und listar_respostas haben Lesezugriff auf alle Formulare.|Aggiungi il server al client IA fidato. listar_formularios e listar_respostas leggono tutti i moduli.|信頼できるAIクライアントにサーバーを追加してください。listar_formulariosとlistar_respostasは全フォームを読み取れます。
Requer Node.js 22.18+ e acesso à mesma pasta de dados do usuário.|Requires Node.js 22.18+ and access to the same user data directory.|Requiere Node.js 22.18+ y acceso a la misma carpeta de datos.|Requiert Node.js 22.18+ et l’accès au même dossier de données.|Benötigt Node.js 22.18+ und Zugriff auf denselben Datenordner.|Richiede Node.js 22.18+ e accesso alla stessa cartella dati.|Node.js 22.18以上と同じユーザーデータフォルダへのアクセスが必要です。
Use /formiga para responder e /formiga-dados para consultar os últimos envios. Configure o bot e os IDs autorizados no .env do PC.|Use /formiga to respond and /formiga-dados to view recent submissions. Configure the bot and authorized IDs in the PC .env.|Usa /formiga para responder y /formiga-dados para consultar los últimos envíos. Configura el bot y los IDs en .env.|Utilisez /formiga pour répondre et /formiga-dados pour consulter les envois. Configurez le bot et les IDs dans .env.|Mit /formiga antworten und /formiga-dados letzte Einsendungen abrufen. Bot und IDs in .env konfigurieren.|Usa /formiga per rispondere e /formiga-dados per gli ultimi invii. Configura bot e ID nel .env.|/formigaで回答し、/formiga-dadosで最新の回答を確認します。ボットと許可IDはPCの.envで設定してください。
Use /formiga e /formiga_ajuda em conversa privada com o bot.|Use /formiga and /formiga_ajuda in a private chat with the bot.|Usa /formiga y /formiga_ajuda en un chat privado con el bot.|Utilisez /formiga et /formiga_ajuda en privé avec le bot.|Nutzen Sie /formiga und /formiga_ajuda im privaten Chat mit dem Bot.|Usa /formiga e /formiga_ajuda in chat privata con il bot.|ボットとのプライベートチャットで/formigaと/formiga_ajudaを使用します。
Selecione o serviço, preencha o modelo e a chave de API. As chaves ficam no computador conectado. Sem IA, o Formiga continua funcionando normalmente.|Select a service and enter the model and API key. Keys stay on the connected computer. Formiga works without AI.|Selecciona un servicio, modelo y clave API. Las claves quedan en el equipo conectado. Formiga funciona sin IA.|Choisissez le service, le modèle et la clé API. Les clés restent sur l’ordinateur connecté. Formiga fonctionne sans IA.|Dienst, Modell und API-Schlüssel eingeben. Schlüssel bleiben auf dem verbundenen Computer. Formiga funktioniert ohne KI.|Seleziona servizio, modello e chiave API. Le chiavi restano sul computer collegato. Formiga funziona senza IA.|サービス、モデル、APIキーを設定します。キーは接続先PCに保存されます。AIなしでも動作します。
Testar conexão pode usar créditos do provedor. Apenas um texto de teste é enviado. Suas respostas não são transmitidas.|Testing may use provider credits. Only a test message is sent. Your responses are not transmitted.|La prueba puede usar créditos. Solo se envía texto de prueba, no tus respuestas.|Le test peut utiliser des crédits. Seul un texte de test est envoyé, pas vos réponses.|Der Test kann Guthaben verbrauchen. Nur ein Testtext wird gesendet, keine Antworten.|Il test può usare crediti. Viene inviato solo testo di prova, non le risposte.|テストはクレジットを使用する場合があります。テスト文のみ送信され、回答は送信されません。
O Ollama precisa estar aberto no computador e o modelo instalado. Sem chave de API.|Ollama must be running on the computer with the model installed. No API key.|Ollama debe estar abierto y el modelo instalado. Sin clave API.|Ollama doit être lancé et le modèle installé. Aucune clé API.|Ollama muss laufen und das Modell installiert sein. Kein API-Schlüssel.|Ollama deve essere in esecuzione e il modello installato. Nessuna chiave API.|Ollamaを起動し、モデルをインストールしてください。APIキーは不要です。
Descreva o objetivo do formulário. Só esse texto será enviado ao modelo escolhido. Não inclua dados privados.|Describe the form’s purpose. Only this text is sent to the selected model. Do not include private data.|Describe el objetivo. Solo ese texto se envía al modelo elegido. No incluyas datos privados.|Décrivez l’objectif. Seul ce texte est envoyé au modèle choisi. N’incluez pas de données privées.|Beschreiben Sie den Zweck. Nur dieser Text wird an das Modell gesendet. Keine privaten Daten eingeben.|Descrivi lo scopo. Solo questo testo viene inviato al modello scelto. Non includere dati privati.|フォームの目的を記述してください。このテキストのみ選択したモデルに送信します。個人情報は含めないでください。
O rascunho abrirá no editor para revisão e permanecerá pausado até você ativá-lo.|The draft opens in the editor for review and stays paused until activated.|El borrador se abre en el editor y queda pausado hasta activarlo.|Le brouillon s’ouvre dans l’éditeur et reste en pause jusqu’à activation.|Der Entwurf öffnet sich im Editor und bleibt bis zur Aktivierung pausiert.|La bozza si apre nell’editor e resta in pausa fino all’attivazione.|下書きは編集画面で開き、有効化するまで停止状態です。
Mostrar URL PostgreSQL|Show PostgreSQL URL|Mostrar URL de PostgreSQL|Afficher l’URL PostgreSQL|PostgreSQL-URL anzeigen|Mostra URL PostgreSQL|PostgreSQL URL を表示
Ocultar URL PostgreSQL|Hide PostgreSQL URL|Ocultar URL de PostgreSQL|Masquer l’URL PostgreSQL|PostgreSQL-URL ausblenden|Nascondi URL PostgreSQL|PostgreSQL URL を隠す
URL PostgreSQL|PostgreSQL URL|URL de PostgreSQL|URL PostgreSQL|PostgreSQL-URL|URL PostgreSQL|PostgreSQL URL
Cole a URL postgresql:// do Neon ou Supabase|Paste the postgresql:// URL from Neon or Supabase|Pega la URL postgresql:// de Neon o Supabase|Collez l’URL postgresql:// de Neon ou Supabase|postgresql://-URL von Neon oder Supabase einfügen|Incolla l’URL postgresql:// di Neon o Supabase|Neon または Supabase の postgresql:// URL を貼り付けてください
URL salva. Deixe em branco para manter.|URL saved. Leave blank to keep it.|URL guardada. Déjalo vacío para conservarla.|URL enregistrée. Laissez vide pour la conserver.|URL gespeichert. Leer lassen, um sie beizubehalten.|URL salvato. Lascia vuoto per mantenerlo.|URL は保存済みです。空欄にすると保持されます。
Configurações salvas e aplicadas.|Settings saved and applied.|Ajustes guardados y aplicados.|Paramètres enregistrés et appliqués.|Einstellungen gespeichert und angewendet.|Impostazioni salvate e applicate.|設定を保存して適用しました。
Verificando configurações…|Checking settings…|Verificando ajustes…|Vérification des paramètres…|Einstellungen werden geprüft…|Verifica delle impostazioni…|設定を確認中…
As alterações são aplicadas ao salvar. Trocar de banco não transfere os dados.|Changes apply when saved. Switching databases does not transfer data.|Los cambios se aplican al guardar. Cambiar de base no transfiere datos.|Les changements s’appliquent à l’enregistrement. Changer de base ne transfère pas les données.|Änderungen gelten ab dem Speichern. Ein Datenbankwechsel überträgt keine Daten.|Le modifiche si applicano al salvataggio. Cambiare database non trasferisce i dati.|保存すると変更が反映されます。データベースを切り替えてもデータは移行されません。
Cada banco mantém seus próprios dados.|Each database keeps its own data.|Cada base conserva sus propios datos.|Chaque base conserve ses données.|Jede Datenbank behält ihre eigenen Daten.|Ogni database conserva i propri dati.|データはデータベースごとに保持されます。
Não foi possível abrir o banco. Confira a conexão e as permissões.|Unable to open database. Check the connection and permissions.|No se pudo abrir la base. Revisa la conexión y los permisos.|Impossible d’ouvrir la base. Vérifiez la connexion et les autorisations.|Datenbank nicht erreichbar. Verbindung und Berechtigungen prüfen.|Impossibile aprire il database. Controlla la connessione e i permessi.|データベースを開けません。接続と権限を確認してください。
Porta pública indisponível.|Public port unavailable.|Puerto público no disponible.|Port public indisponible.|Öffentlicher Port nicht verfügbar.|Porta pubblica non disponibile.|公開ポートを利用できません。
Qualquer pessoa com o link pode responder, mesmo com a janela fechada.|Anyone with the link can respond even when the window is closed.|Cualquiera con el enlace puede responder incluso con la ventana cerrada.|Toute personne ayant le lien peut répondre même si la fenêtre est fermée.|Auch bei geschlossenem Fenster kann jeder mit dem Link antworten.|Chiunque abbia il link può rispondere anche a finestra chiusa.|ウィンドウを閉じても、リンクを知っている人は回答できます。
Ao fechar a janela, o túnel continua ativo no PC. Para encerrar, use o menu da bandeja ou pare o túnel aqui.|The tunnel stays active on your PC when you close the window. Use the tray menu to quit or stop the tunnel here.|Al cerrar la ventana, el túnel sigue activo en el PC. Usa el menú de la bandeja para salir o detén el túnel aquí.|Le tunnel reste actif sur le PC après fermeture de la fenêtre. Quittez via la zone de notification ou arrêtez le tunnel ici.|Der Tunnel bleibt bei geschlossenem Fenster aktiv. Über das Infobereichsmenü beenden oder den Tunnel hier stoppen.|Il tunnel resta attivo sul PC quando chiudi la finestra. Esci dal menu nell’area di notifica o arresta il tunnel qui.|ウィンドウを閉じてもトンネルは PC 上で動作します。トレイから終了するか、ここでトンネルを停止してください。
Ao sair, o acesso pelo celular será encerrado neste aparelho.|Signing out ends mobile access on this device.|Al salir se cierra el acceso móvil en este dispositivo.|La déconnexion met fin à l’accès mobile sur cet appareil.|Abmelden beendet den mobilen Zugriff auf diesem Gerät.|Uscendo termina l’accesso mobile su questo dispositivo.|ログアウトするとこの端末のモバイルアクセスが終了します。
O painel local pede sua senha ao iniciar uma nova sessão.|The local dashboard asks for your password when starting a new session.|El panel local pide tu contraseña al iniciar una sesión.|Le tableau de bord local demande le mot de passe à chaque nouvelle session.|Das lokale Dashboard fragt bei einer neuen Sitzung nach dem Passwort.|Il pannello locale chiede la password a ogni nuova sessione.|新しいセッションではパスワードが必要です。
respostas|responses|respuestas|réponses|Antworten|risposte|回答
Ex. Pesquisa de satisfação|E.g. Satisfaction survey|Ej. Encuesta de satisfacción|Ex. Enquête de satisfaction|Z. B. Zufriedenheitsumfrage|Es. Sondaggio di soddisfazione|例：満足度調査
Ex. pesquisa-satisfacao (vazio gera automático)|E.g. satisfaction-survey (blank auto-generates)|Ej. encuesta-satisfaccion (vacío genera automáticamente)|Ex. enquete-satisfaction (vide = automatique)|Z. B. zufriedenheit (leer = automatisch)|Es. sondaggio (vuoto = automatico)|例：satisfaction-survey（空欄で自動生成）
Ex. contato-vendas (vazio gera automático)|E.g. sales-contact (blank auto-generates)|Ej. contacto-ventas (vacío genera automáticamente)|Ex. contact-ventes (vide = automatique)|Z. B. verkauf-kontakt (leer = automatisch)|Es. contatto-vendite (vuoto = automatico)|例：sales-contact（空欄で自動生成）
Ex. Pesquisa de satisfação com cinco perguntas sobre atendimento.|E.g. Satisfaction survey with five questions about service.|Ej. Encuesta de satisfacción con cinco preguntas sobre atención.|Ex. Enquête de satisfaction de cinq questions sur le service.|Z. B. Zufriedenheitsumfrage mit fünf Fragen zum Service.|Es. Sondaggio con cinque domande sul servizio.|例：サービスについて5問の満足度調査。
Nenhuma URL salva ainda. Clique em Criar URL no banco para gerar um endereço persistido.|No saved URL yet. Click Create URL in database to generate a persistent address.|Aún no hay URL guardada. Pulsa Crear URL en la base para generar una dirección persistente.|Aucune URL enregistrée. Cliquez sur Créer l’URL dans la base pour générer une adresse persistante.|Noch keine URL gespeichert. Klicken Sie auf URL in Datenbank erstellen, um eine dauerhafte Adresse zu erzeugen.|Nessun URL salvato. Clicca Crea URL nel database per generare un indirizzo persistente.|まだURLがありません。DBにURLを作成して永続的なアドレスを生成します。
Idioma|Language|Idioma|Langue|Sprache|Lingua|言語
Automático (país)|Automatic (region)|Automático (país)|Automatique (pays)|Automatisch (Land)|Automatico (paese)|自動（地域）
Tema|Theme|Tema|Thème|Design|Tema|テーマ
Formulários|Forms|Formularios|Formulaires|Formulare|Moduli|フォーム
Respostas|Responses|Respuestas|Réponses|Antworten|Risposte|回答
Conexões|Connections|Conexiones|Connexions|Verbindungen|Connessioni|接続
Ajustes|Settings|Ajustes|Paramètres|Einstellungen|Impostazioni|設定
Sair|Sign out|Salir|Déconnexion|Abmelden|Esci|ログアウト
Local|Local|Local|Local|Lokal|Locale|ローカル
Pareado|Paired|Vinculado|Associé|Gekoppelt|Associato|ペアリング済み
Atualizar|Refresh|Actualizar|Actualiser|Aktualisieren|Aggiorna|更新
Painel local|Local dashboard|Panel local|Tableau de bord local|Lokales Dashboard|Pannello locale|ローカル管理画面
Crie sua senha|Create your password|Crea tu contraseña|Créez votre mot de passe|Passwort erstellen|Crea la tua password|パスワードを作成
Boas-vindas de volta|Welcome back|Bienvenido de nuevo|Bon retour|Willkommen zurück|Bentornato|おかえりなさい
Essa senha protege seus formulários e respostas neste computador.|This password protects your forms and responses on this computer.|Esta contraseña protege tus formularios y respuestas en este equipo.|Ce mot de passe protège vos formulaires et réponses sur cet ordinateur.|Dieses Passwort schützt Formulare und Antworten auf diesem Computer.|Questa password protegge moduli e risposte su questo computer.|このパスワードは端末内のフォームと回答を保護します。
Entre para gerenciar seus formulários.|Sign in to manage your forms.|Inicia sesión para gestionar tus formularios.|Connectez-vous pour gérer vos formulaires.|Melden Sie sich an, um Formulare zu verwalten.|Accedi per gestire i tuoi moduli.|ログインしてフォームを管理します。
Senha|Password|Contraseña|Mot de passe|Passwort|Password|パスワード
Pelo menos 10 caracteres|At least 10 characters|Al menos 10 caracteres|Au moins 10 caractères|Mindestens 10 Zeichen|Almeno 10 caratteri|10文字以上
Sua senha|Your password|Tu contraseña|Votre mot de passe|Ihr Passwort|La tua password|パスワード
Confirmar senha|Confirm password|Confirmar contraseña|Confirmer le mot de passe|Passwort bestätigen|Conferma password|パスワード確認
Repita a senha|Repeat password|Repite la contraseña|Répétez le mot de passe|Passwort wiederholen|Ripeti la password|パスワードを再入力
Criar senha e entrar|Create password and sign in|Crear contraseña e iniciar sesión|Créer le mot de passe et se connecter|Passwort erstellen und anmelden|Crea password e accedi|パスワードを作成してログイン
Entrar no painel|Sign in|Entrar al panel|Se connecter|Anmelden|Accedi al pannello|ログイン
Acesso restrito a este computador|Access restricted to this computer|Acceso restringido a este equipo|Accès limité à cet ordinateur|Zugriff auf diesen Computer beschränkt|Accesso limitato a questo computer|この端末のみアクセス可能
Formulários conversacionais que viram dados privados para agentes de IA.|Conversational forms that become private data for AI agents.|Formularios conversacionales que se convierten en datos privados para agentes de IA.|Des formulaires conversationnels qui deviennent des données privées pour agents IA.|Konversationsformulare als private Daten für KI-Agenten.|Moduli conversazionali che diventano dati privati per agenti IA.|対話型フォームからAIエージェント用のプライベートデータへ。
Android / Pareamento|Android / Pairing|Android / Vinculación|Android / Association|Android / Kopplung|Android / Associazione|Android / ペアリング
Conecte seu PC|Connect your PC|Conecta tu PC|Connectez votre PC|PC verbinden|Collega il PC|PCに接続
Na mesma rede Wi-Fi, abra Conexões no computador e clique em Parear celular. Escolha o IP da sua rede.|On the same Wi-Fi network, open Connections on the computer and choose Pair phone. Select your network IP.|En la misma red Wi-Fi, abre Conexiones y pulsa Vincular móvil. Elige la IP de tu red.|Sur le même Wi-Fi, ouvrez Connexions et choisissez Associer le téléphone. Sélectionnez l’adresse IP.|Öffnen Sie im selben WLAN Verbindungen und wählen Sie Handy koppeln. Wählen Sie die Netzwerk-IP.|Sulla stessa rete Wi-Fi, apri Connessioni e scegli Associa telefono. Seleziona l’IP.|同じWi-FiでPCの接続画面を開き、スマートフォンをペアリングしてIPを選択します。
Ler QR Code|Scan QR code|Escanear QR|Scanner le code QR|QR-Code scannen|Scansiona QR|QRコードを読み取る
Ou cole o código de pareamento|Or paste the pairing code|O pega el código de vinculación|Ou collez le code d’association|Oder Kopplungscode einfügen|Oppure incolla il codice|またはペアリングコードを貼り付け
Conectar|Connect|Conectar|Connecter|Verbinden|Connetti|接続
O código vale por 3 minutos. Use apenas o código gerado pelo seu computador.|The code lasts 3 minutes. Only use the code generated by your computer.|El código dura 3 minutos. Usa solo el generado por tu equipo.|Le code est valable 3 minutes. Utilisez uniquement celui de votre ordinateur.|Der Code gilt 3 Minuten. Verwenden Sie nur den Code Ihres Computers.|Il codice dura 3 minuti. Usa solo quello del tuo computer.|コードは3分間有効です。自分のPCで生成したコードのみ使ってください。
Novo formulário|New form|Nuevo formulario|Nouveau formulaire|Neues Formular|Nuovo modulo|新しいフォーム
Criar com IA|Create with AI|Crear con IA|Créer avec l’IA|Mit KI erstellen|Crea con IA|AIで作成
Crie, compartilhe e acompanhe as conversas.|Create, share and track conversations.|Crea, comparte y sigue conversaciones.|Créez, partagez et suivez les conversations.|Erstellen, teilen und verfolgen Sie Gespräche.|Crea, condividi e segui le conversazioni.|会話を作成、共有、追跡します。
Ativo|Active|Activo|Actif|Aktiv|Attivo|有効
Pausado|Paused|Pausado|En pause|Pausiert|In pausa|一時停止
Editar|Edit|Editar|Modifier|Bearbeiten|Modifica|編集
Pausar|Pause|Pausar|Mettre en pause|Pausieren|Metti in pausa|一時停止
Ativar|Activate|Activar|Activer|Aktivieren|Attiva|有効化
Ver respostas|View responses|Ver respuestas|Voir les réponses|Antworten anzeigen|Vedi risposte|回答を表示
Responder|Respond|Responder|Répondre|Antworten|Rispondi|回答する
Compartilhar|Share|Compartir|Partager|Teilen|Condividi|共有
Primeiros passos|Getting started|Primeros pasos|Premiers pas|Erste Schritte|Primi passi|はじめに
Uma pergunta|One question|Una pregunta|Une question|Eine Frage|Una domanda|一問ずつ
de cada vez.|at a time.|a la vez.|à la fois.|nach der anderen.|alla volta.|回答します。
Escreva as perguntas. A Formiga organiza cada conversa em uma resposta estruturada.|Write your questions. Formiga organizes each conversation into a structured response.|Escribe las preguntas. Formiga organiza cada conversación en una respuesta estructurada.|Écrivez vos questions. Formiga organise chaque conversation en réponse structurée.|Schreiben Sie Fragen. Formiga organisiert jedes Gespräch als strukturierte Antwort.|Scrivi le domande. Formiga organizza ogni conversazione in una risposta strutturata.|質問を作成すると、Formigaが各会話を構造化された回答に整理します。
Começar do zero|Start from scratch|Empezar de cero|Partir de zéro|Neu beginnen|Inizia da zero|最初から作成
Ou comece com um modelo|Or start with a template|O empieza con una plantilla|Ou partez d’un modèle|Oder mit einer Vorlage beginnen|Oppure inizia da un modello|またはテンプレートから作成
Feedback de produto|Product feedback|Opinión del producto|Avis sur le produit|Produktfeedback|Feedback sul prodotto|製品フィードバック
Briefing de projeto|Project briefing|Resumen del proyecto|Brief de projet|Projektbriefing|Brief di progetto|プロジェクト概要
Voltar|Back|Volver|Retour|Zurück|Indietro|戻る
Salvar formulário|Save form|Guardar formulario|Enregistrer le formulaire|Formular speichern|Salva modulo|フォームを保存
Editar formulário|Edit form|Editar formulario|Modifier le formulaire|Formular bearbeiten|Modifica modulo|フォームを編集
Título|Title|Título|Titre|Titel|Titolo|タイトル
Introdução opcional|Optional introduction|Introducción opcional|Introduction facultative|Optionale Einführung|Introduzione facoltativa|任意の説明
Receber respostas|Accept responses|Recibir respuestas|Accepter les réponses|Antworten annehmen|Accetta risposte|回答を受け付ける
Tema do formulário público|Public form theme|Tema del formulario público|Thème du formulaire public|Design des öffentlichen Formulars|Tema del modulo pubblico|公開フォームのテーマ
Automático|Automatic|Automático|Automatique|Automatisch|Automatico|自動
Claro|Light|Claro|Clair|Hell|Chiaro|ライト
Escuro|Dark|Oscuro|Sombre|Dunkel|Scuro|ダーク
Pergunta|Question|Pregunta|Question|Frage|Domanda|質問
PERGUNTA|QUESTION|PREGUNTA|QUESTION|FRAGE|DOMANDA|質問
Subir|Move up|Subir|Monter|Nach oben|Sposta in alto|上へ
Descer|Move down|Bajar|Descendre|Nach unten|Sposta in basso|下へ
Adicionar servidor Discord|Add Discord server|Añadir servidor de Discord|Ajouter un serveur Discord|Discord-Server hinzufügen|Aggiungi server Discord|Discordサーバーを追加
Adicionar chat Telegram|Add Telegram chat|Añadir chat de Telegram|Ajouter un chat Telegram|Telegram-Chat hinzufügen|Aggiungi chat Telegram|Telegramチャットを追加
Servidor Discord|Discord server|Servidor de Discord|Serveur Discord|Discord-Server|Server Discord|Discordサーバー
Chat Telegram|Telegram chat|Chat de Telegram|Chat Telegram|Telegram-Chat|Chat Telegram|Telegramチャット
ID do servidor|Server ID|ID del servidor|ID du serveur|Server-ID|ID server|サーバーID
ID do canal (opcional)|Channel ID (optional)|ID del canal (opcional)|ID du canal (facultatif)|Kanal-ID (optional)|ID canale (facoltativo)|チャンネルID（任意）
ID do chat|Chat ID|ID del chat|ID du chat|Chat-ID|ID chat|チャットID
IDs dos administradores (opcional)|Admin IDs (optional)|IDs de administradores (opcional)|ID des administrateurs (facultatif)|Admin-IDs (optional)|ID amministratori (facoltativo)|管理者ID（任意）
Remover|Remove|Eliminar|Supprimer|Entfernen|Rimuovi|削除
Escreva uma pergunta|Write a question|Escribe una pregunta|Écrivez une question|Frage eingeben|Scrivi una domanda|質問を入力
Tipo de resposta|Response type|Tipo de respuesta|Type de réponse|Antworttyp|Tipo di risposta|回答形式
Texto curto|Short text|Texto corto|Texte court|Kurztext|Testo breve|短文
Texto longo|Long text|Texto largo|Texte long|Langtext|Testo lungo|長文
E-mail|Email|Correo electrónico|E-mail|E-Mail|E-mail|メール
Número|Number|Número|Nombre|Zahl|Numero|数値
Escolha única|Single choice|Opción única|Choix unique|Einzelauswahl|Scelta singola|単一選択
Obrigatória|Required|Obligatoria|Obligatoire|Pflichtfeld|Obbligatoria|必須
Opcional|Optional|Opcional|Facultatif|Optional|Facoltativo|任意
Opções, uma por linha (2 a 16)|Options, one per line (2 to 16)|Opciones, una por línea (2 a 16)|Options, une par ligne (2 à 16)|Optionen, eine pro Zeile (2 bis 16)|Opzioni, una per riga (da 2 a 16)|選択肢（1行に1つ、2〜16）
URL de acesso|Access URL|URL de acceso|URL d’accès|Zugriffs-URL|URL di accesso|アクセスURL
Salva no banco de dados|Saved in database|Guardada en la base de datos|Enregistrée dans la base|In Datenbank gespeichert|Salvata nel database|DBに保存
Caminho personalizado opcional|Optional custom path|Ruta personalizada opcional|Chemin personnalisé facultatif|Optionaler eigener Pfad|Percorso personalizzato facoltativo|任意のカスタムパス
Adicionar pergunta|Add question|Añadir pregunta|Ajouter une question|Frage hinzufügen|Aggiungi domanda|質問を追加
Criar URL e salvar|Create URL and save|Crear URL y guardar|Créer l’URL et enregistrer|URL erstellen und speichern|Crea URL e salva|URLを作成して保存
As mais recentes aparecem primeiro.|Most recent first.|Las más recientes aparecen primero.|Les plus récentes en premier.|Neueste zuerst.|Le più recenti per prime.|新しい順に表示します。
Exportar JSON|Export JSON|Exportar JSON|Exporter JSON|JSON exportieren|Esporta JSON|JSONをエクスポート
Filtrar por formulário|Filter by form|Filtrar por formulario|Filtrer par formulaire|Nach Formular filtern|Filtra per modulo|フォームで絞り込む
Todos os formulários|All forms|Todos los formularios|Tous les formulaires|Alle Formulare|Tutti i moduli|すべてのフォーム
Nenhuma resposta por aqui.|No responses yet.|Todavía no hay respuestas.|Aucune réponse pour le moment.|Noch keine Antworten.|Nessuna risposta.|まだ回答がありません。
Os próximos envios aparecerão nesta tela.|Future submissions will appear here.|Los próximos envíos aparecerán aquí.|Les prochains envois apparaîtront ici.|Künftige Einsendungen erscheinen hier.|I prossimi invii appariranno qui.|今後の回答はここに表示されます。
Anterior|Previous|Anterior|Précédent|Zurück|Precedente|前へ
Próxima|Next|Siguiente|Suivant|Weiter|Successiva|次へ
Copiar|Copy|Copiar|Copier|Kopieren|Copia|コピー
Copiado.|Copied.|Copiado.|Copié.|Kopiert.|Copiato.|コピーしました。
Ative o formulário antes de compartilhar.|Activate the form before sharing.|Activa el formulario antes de compartirlo.|Activez le formulaire avant de le partager.|Aktivieren Sie das Formular vor dem Teilen.|Attiva il modulo prima di condividerlo.|共有前にフォームを有効にしてください。
URLs salvas no banco de dados|URLs saved in the database|URLs guardadas en la base de datos|URL enregistrées dans la base|In der Datenbank gespeicherte URLs|URL salvati nel database|DBに保存済みのURL
Criar nova URL (opcional: caminho personalizado)|Create new URL (optional custom path)|Crear nueva URL (ruta personalizada opcional)|Créer une URL (chemin personnalisé facultatif)|Neue URL erstellen (optionaler Pfad)|Crea nuovo URL (percorso facoltativo)|新しいURLを作成（任意のパス）
Criar URL no banco|Create URL in database|Crear URL en la base|Créer l’URL dans la base|URL in Datenbank erstellen|Crea URL nel database|DBにURLを作成
Abrir formulário|Open form|Abrir formulario|Ouvrir le formulaire|Formular öffnen|Apri modulo|フォームを開く
Link direto (ID)|Direct link (ID)|Enlace directo (ID)|Lien direct (ID)|Direktlink (ID)|Link diretto (ID)|直接リンク（ID）
Copiar link|Copy link|Copiar enlace|Copier le lien|Link kopieren|Copia link|リンクをコピー
Incorporar no site|Embed on website|Insertar en sitio web|Intégrer au site|In Website einbetten|Incorpora nel sito|サイトに埋め込む
Copiar HTML|Copy HTML|Copiar HTML|Copier HTML|HTML kopieren|Copia HTML|HTMLをコピー
Integrações do seu computador.|Integrations on your computer.|Integraciones de tu equipo.|Intégrations de votre ordinateur.|Integrationen Ihres Computers.|Integrazioni del computer.|PCの連携機能。
Parear celular|Pair phone|Vincular móvil|Associer le téléphone|Handy koppeln|Associa telefono|スマートフォンをペアリング
Desconectar|Disconnect|Desconectar|Déconnecter|Trennen|Disconnetti|切断
Copiar código|Copy code|Copiar código|Copier le code|Code kopieren|Copia codice|コードをコピー
Servidor MCP|MCP server|Servidor MCP|Serveur MCP|MCP-Server|Server MCP|MCPサーバー
Copiar configuração|Copy configuration|Copiar configuración|Copier la configuration|Konfiguration kopieren|Copia configurazione|設定をコピー
Desligado|Off|Desactivado|Arrêté|Aus|Spento|停止中
Aguardando|Waiting|Esperando|En attente|Wartet|In attesa|待機中
Conectado|Connected|Conectado|Connecté|Verbunden|Connesso|接続済み
Conectando|Connecting|Conectando|Connexion|Verbindet|Connessione|接続中
Provedores de IA (opcional)|AI providers (optional)|Proveedores de IA (opcional)|Fournisseurs IA (facultatif)|KI-Anbieter (optional)|Provider IA (facoltativo)|AIプロバイダー（任意）
Desativado|Disabled|Desactivado|Désactivé|Deaktiviert|Disattivato|無効
Provedor|Provider|Proveedor|Fournisseur|Anbieter|Provider|プロバイダー
Salvar provedor|Save provider|Guardar proveedor|Enregistrer le fournisseur|Anbieter speichern|Salva provider|プロバイダーを保存
Testar conexão|Test connection|Probar conexión|Tester la connexion|Verbindung testen|Testa connessione|接続テスト
ID do modelo|Model ID|ID del modelo|ID du modèle|Modell-ID|ID modello|モデルID
ID do modelo no provedor|Provider model ID|ID del modelo del proveedor|ID du modèle du fournisseur|Modell-ID beim Anbieter|ID modello del provider|プロバイダーのモデルID
Endereço do Ollama|Ollama address|Dirección de Ollama|Adresse Ollama|Ollama-Adresse|Indirizzo Ollama|Ollamaアドレス
Chave de API (opcional para salvar)|API key (optional to save)|Clave API (opcional al guardar)|Clé API (facultative)|API-Schlüssel (optional)|Chiave API (facoltativa)|APIキー（保存時は任意）
Chave salva — vazio mantém|Key saved — blank keeps it|Clave guardada — vacío conserva|Clé enregistrée — vide pour conserver|Schlüssel gespeichert — leer lassen zum Behalten|Chiave salvata — vuoto mantiene|保存済みキー（空欄で維持）
Cole sua chave de API|Paste your API key|Pega tu clave API|Collez votre clé API|API-Schlüssel einfügen|Incolla la chiave API|APIキーを貼り付け
Remover chave salva|Remove saved key|Eliminar clave guardada|Supprimer la clé enregistrée|Gespeicherten Schlüssel entfernen|Rimuovi chiave salvata|保存済みキーを削除
ID da conta Cloudflare|Cloudflare account ID|ID de cuenta Cloudflare|ID de compte Cloudflare|Cloudflare-Konto-ID|ID account Cloudflare|CloudflareアカウントID
Ative um provedor para usar os recursos de IA.|Enable a provider to use AI features.|Activa un proveedor para usar las funciones de IA.|Activez un fournisseur pour les fonctions IA.|Aktivieren Sie einen Anbieter für KI-Funktionen.|Attiva un provider per usare le funzioni IA.|AI機能を使うにはプロバイダーを有効にしてください。
Criar formulário com IA|Create form with AI|Crear formulario con IA|Créer un formulaire avec l’IA|Formular mit KI erstellen|Crea modulo con IA|AIでフォームを作成
Descrição|Description|Descripción|Description|Beschreibung|Descrizione|説明
Gerar rascunho|Generate draft|Generar borrador|Générer un brouillon|Entwurf erstellen|Genera bozza|下書きを生成
Configuração do servidor|Server configuration|Configuración del servidor|Configuration du serveur|Serverkonfiguration|Configurazione server|サーバー設定
Banco de dados|Database|Base de datos|Base de données|Datenbank|Database|データベース
URL pública (opcional)|Public URL (optional)|URL pública (opcional)|URL publique (facultative)|Öffentliche URL (optional)|URL pubblico (facoltativo)|公開URL（任意）
Porta pública (opcional)|Public port (optional)|Puerto público (opcional)|Port public (facultatif)|Öffentlicher Port (optional)|Porta pubblica (facoltativa)|公開ポート（任意）
Token Discord (opcional)|Discord token (optional)|Token Discord (opcional)|Jeton Discord (facultatif)|Discord-Token (optional)|Token Discord (facoltativo)|Discordトークン（任意）
Mostrar token|Show token|Mostrar token|Afficher le jeton|Token anzeigen|Mostra token|トークンを表示
Ocultar token|Hide token|Ocultar token|Masquer le jeton|Token ausblenden|Nascondi token|トークンを隠す
Cole o token|Paste the token|Pega el token|Collez le jeton|Token einfügen|Incolla il token|トークンを貼り付け
ID servidor Discord (opcional)|Discord server ID (optional)|ID servidor Discord (opcional)|ID serveur Discord (facultatif)|Discord-Server-ID (optional)|ID server Discord (facoltativo)|DiscordサーバーID（任意）
ID canal Discord (opcional)|Discord channel ID (optional)|ID canal Discord (opcional)|ID canal Discord (facultatif)|Discord-Kanal-ID (optional)|ID canale Discord (facoltativo)|DiscordチャンネルID（任意）
IDs administradores Discord (opcional)|Discord admin IDs (optional)|IDs administradores Discord (opcional)|IDs administrateurs Discord (facultatif)|Discord-Admin-IDs (optional)|ID amministratori Discord (facoltativo)|Discord管理者ID（任意）
Token Telegram (opcional)|Telegram token (optional)|Token Telegram (opcional)|Jeton Telegram (facultatif)|Telegram-Token (optional)|Token Telegram (facoltativo)|Telegramトークン（任意）
Sincronizar comandos Telegram|Sync Telegram commands|Sincronizar comandos de Telegram|Synchroniser les commandes Telegram|Telegram-Befehle synchronisieren|Sincronizza comandi Telegram|Telegramコマンドを同期
Sincronizar comandos Discord|Sync Discord commands|Sincronizar comandos de Discord|Synchroniser les commandes Discord|Discord-Befehle synchronisieren|Sincronizza comandi Discord|Discordコマンドを同期
Sincronizando comandos…|Syncing commands…|Sincronizando comandos…|Synchronisation des commandes…|Befehle werden synchronisiert…|Sincronizzazione comandi…|コマンドを同期中…
Configure e salve um token válido do Telegram primeiro.|Configure and save a valid Telegram token first.|Configura y guarda primero un token válido de Telegram.|Configurez et enregistrez d’abord un jeton Telegram valide.|Konfigurieren und speichern Sie zuerst einen gültigen Telegram-Token.|Configura e salva prima un token Telegram valido.|先に有効なTelegramトークンを設定して保存してください。
Não foi possível sincronizar os comandos do Telegram. Confira o token e a conexão.|Could not sync Telegram commands. Check the token and connection.|No se pudieron sincronizar los comandos de Telegram. Revisa el token y la conexión.|Impossible de synchroniser les commandes Telegram. Vérifiez le jeton et la connexion.|Telegram-Befehle konnten nicht synchronisiert werden. Prüfen Sie Token und Verbindung.|Impossibile sincronizzare i comandi Telegram. Controlla token e connessione.|Telegramコマンドを同期できませんでした。トークンと接続を確認してください。
ID chat Telegram (opcional)|Telegram chat ID (optional)|ID chat Telegram (opcional)|ID chat Telegram (facultatif)|Telegram-Chat-ID (optional)|ID chat Telegram (facoltativo)|TelegramチャットID（任意）
IDs administradores Telegram (opcional)|Telegram admin IDs (optional)|IDs administradores Telegram (opcional)|IDs administrateurs Telegram (facultatif)|Telegram-Admin-IDs (optional)|ID amministratori Telegram (facoltativo)|Telegram管理者ID（任意）
Vazio mantém o valor atual|Leave blank to keep current value|Vacío conserva el valor actual|Laisser vide pour conserver la valeur|Leer lassen, um Wert zu behalten|Vuoto mantiene il valore attuale|空欄で現在の値を維持
Salvar configurações|Save settings|Guardar configuración|Enregistrer les paramètres|Einstellungen speichern|Salva impostazioni|設定を保存
Copiar caminho|Copy path|Copiar ruta|Copier le chemin|Pfad kopieren|Copia percorso|パスをコピー
Endereço dos formulários|Forms address|Dirección de formularios|Adresse des formulaires|Formularadresse|Indirizzo dei moduli|フォームのアドレス
Sessão|Session|Sesión|Session|Sitzung|Sessione|セッション
Fechar|Close|Cerrar|Fermer|Schließen|Chiudi|閉じる
Digite sua resposta…|Enter your answer…|Escribe tu respuesta…|Saisissez votre réponse…|Antwort eingeben…|Inserisci la risposta…|回答を入力…
Enviar|Submit|Enviar|Envoyer|Absenden|Invia|送信
Continuar|Continue|Continuar|Continuer|Weiter|Continua|続ける
As respostas serão enviadas ao responsável pelo formulário.|Responses will be sent to the form owner.|Las respuestas se enviarán al responsable del formulario.|Les réponses seront envoyées au responsable du formulaire.|Antworten werden an den Formularinhaber gesendet.|Le risposte saranno inviate al responsabile del modulo.|回答はフォーム管理者に送信されます。
Resposta recebida!|Response received!|¡Respuesta recibida!|Réponse reçue !|Antwort erhalten!|Risposta ricevuta!|回答を受信しました！
Obrigado pelo seu tempo.|Thank you for your time.|Gracias por tu tiempo.|Merci pour votre temps.|Vielen Dank für Ihre Zeit.|Grazie per il tuo tempo.|ご回答ありがとうございました。
Voltar aos formulários|Back to forms|Volver a los formularios|Retour aux formulaires|Zurück zu Formularen|Torna ai moduli|フォーム一覧へ
Responda para continuar.|Answer to continue.|Responde para continuar.|Répondez pour continuer.|Antworten Sie, um fortzufahren.|Rispondi per continuare.|続けるには回答してください。
Digite um número válido.|Enter a valid number.|Introduce un número válido.|Saisissez un nombre valide.|Geben Sie eine gültige Zahl ein.|Inserisci un numero valido.|有効な数値を入力してください。
Gerando rascunho…|Generating draft…|Generando borrador…|Génération du brouillon…|Entwurf wird erstellt…|Generazione bozza…|下書きを生成中…
Provedor salvo.|Provider saved.|Proveedor guardado.|Fournisseur enregistré.|Anbieter gespeichert.|Provider salvato.|プロバイダーを保存しました。
Testando conexão…|Testing connection…|Probando conexión…|Test de connexion…|Verbindung wird getestet…|Test connessione…|接続テスト中…
Conexão bem-sucedida. O modelo respondeu.|Connection successful. The model responded.|Conexión exitosa. El modelo respondió.|Connexion réussie. Le modèle a répondu.|Verbindung erfolgreich. Modell hat geantwortet.|Connessione riuscita. Il modello ha risposto.|接続成功。モデルが応答しました。
Formulário salvo.|Form saved.|Formulario guardado.|Formulaire enregistré.|Formular gespeichert.|Modulo salvato.|フォームを保存しました。
Formulário salvo e URL criada no banco.|Form saved and URL created in database.|Formulario guardado y URL creada en la base.|Formulaire enregistré et URL créée.|Formular gespeichert und URL erstellt.|Modulo salvato e URL creato.|フォームとURLを保存しました。
URL criada no banco de dados.|URL created in database.|URL creada en la base de datos.|URL créée dans la base.|URL in Datenbank erstellt.|URL creato nel database.|DBにURLを作成しました。
URL removida.|URL removed.|URL eliminada.|URL supprimée.|URL entfernt.|URL rimosso.|URLを削除しました。
Sessão encerrada.|Session ended.|Sesión finalizada.|Session terminée.|Sitzung beendet.|Sessione terminata.|セッションが終了しました。
Falha ao conectar ao computador.|Unable to connect to computer.|No se pudo conectar al equipo.|Connexion à l’ordinateur impossible.|Verbindung zum Computer fehlgeschlagen.|Impossibile connettersi al computer.|PCに接続できません。
Falha de conexão. Tente novamente.|Connection failed. Try again.|Error de conexión. Inténtalo de nuevo.|Connexion échouée. Réessayez.|Verbindung fehlgeschlagen. Erneut versuchen.|Connessione fallita. Riprova.|接続に失敗しました。再試行してください。
As senhas precisam ser iguais.|Passwords must match.|Las contraseñas deben coincidir.|Les mots de passe doivent correspondre.|Passwörter müssen übereinstimmen.|Le password devono coincidere.|パスワードが一致していません。
Senha incorreta.|Incorrect password.|Contraseña incorrecta.|Mot de passe incorrect.|Falsches Passwort.|Password errata.|パスワードが違います。
Formulário fechado ou indisponível.|Form closed or unavailable.|Formulario cerrado o no disponible.|Formulaire fermé ou indisponible.|Formular geschlossen oder nicht verfügbar.|Modulo chiuso o non disponibile.|フォームは終了済み、または利用できません。
Este formulário está fechado.|This form is closed.|Este formulario está cerrado.|Ce formulaire est fermé.|Dieses Formular ist geschlossen.|Questo modulo è chiuso.|このフォームは終了しました。
O formulário mudou. Recarregue para responder.|The form changed. Reload to respond.|El formulario cambió. Recarga para responder.|Le formulaire a changé. Rechargez pour répondre.|Formular geändert. Zum Antworten neu laden.|Il modulo è cambiato. Ricarica per rispondere.|フォームが変更されました。再読み込みしてください。
Digite um e-mail válido.|Enter a valid email.|Introduce un correo válido.|Saisissez un e-mail valide.|Geben Sie eine gültige E-Mail ein.|Inserisci un’e-mail valida.|有効なメールを入力してください。
Selecione uma das opções.|Select one option.|Selecciona una opción.|Sélectionnez une option.|Wählen Sie eine Option.|Seleziona un’opzione.|選択肢を選んでください。`;
const dict={};for(const row of rows.split('\n')){const fields=row.split('|');if(fields.length!==7)throw Error('Invalid locale row: '+fields[0]);dict[fields[0]]=fields}
const names=['Português','English','Español','Français','Deutsch','Italiano','日本語'];
let mode='auto';try{mode=localStorage.getItem('formiga-language')||'auto'}catch{}
if(!codes.includes(mode)&&mode!=='auto')mode='auto';
const detected=()=>{for(const locale of navigator.languages||[navigator.language]){const code=String(locale).toLowerCase().split('-')[0];if(codes.includes(code))return code}return 'pt'};
const lang=()=>mode==='auto'?detected():mode;
const t=s=>{let raw=String(s??''),key=raw.trim(),value=dict[key]?.[codes.indexOf(lang())];if(value===undefined){const patterns=[[/^(\d+) respostas salvas$/,'{n} respostas salvas'],[/^(\d+) perguntas$/,'{n} perguntas'],[/^(\d+) perguntas · Editável$/,'{n} perguntas · Editável'],[/^(\d+) (?:criada|criadas)$/,'{n} criadas'],[/^(Pergunta|PERGUNTA) (\d+)(.*)$/,'question'],[/^(\d+) no total · (\d+) recebendo respostas$/,'total']];for(const [re,k] of patterns){const m=key.match(re);if(!m)continue;const at=codes.indexOf(lang());if(k==='question')value=t(m[1])+' '+m[2]+m[3];else if(k==='total')value=[key,m[1]+' total · '+m[2]+' accepting responses',m[1]+' en total · '+m[2]+' activos',m[1]+' au total · '+m[2]+' ouverts',m[1]+' gesamt · '+m[2]+' aktiv',m[1]+' totali · '+m[2]+' attivi',m[1]+'件中 '+m[2]+'件受付中'][at];else value=({'{n} respostas salvas':['{n} respostas salvas','{n} saved responses','{n} respuestas guardadas','{n} réponses enregistrées','{n} gespeicherte Antworten','{n} risposte salvate','保存済み回答 {n}件'],'{n} perguntas':['{n} perguntas','{n} questions','{n} preguntas','{n} questions','{n} Fragen','{n} domande','質問 {n}件'],'{n} perguntas · Editável':['{n} perguntas · Editável','{n} questions · Editable','{n} preguntas · Editable','{n} questions · Modifiable','{n} Fragen · Bearbeitbar','{n} domande · Modificabile','質問 {n}件 · 編集可'],'{n} criadas':['{n} criadas','{n} created','{n} creadas','{n} créées','{n} erstellt','{n} creati','{n}件作成済み']})[k][at].replace('{n}',m[1]);break}}
return value===undefined?raw:raw.replace(key,()=>value)};
const originals=new WeakMap(),attrs=new WeakMap();
function localize(base=document){
 const walker=document.createTreeWalker(base,NodeFilter.SHOW_TEXT);let node;
 while(node=walker.nextNode()){const el=node.parentElement;if(!el||el.closest('script,style,code,pre,textarea,[translate="no"],.language-menu'))continue;let entry=originals.get(node);if(!entry||node.nodeValue!==entry.last)entry={original:node.nodeValue};entry.last=t(entry.original);originals.set(node,entry);if(node.nodeValue!==entry.last)node.nodeValue=entry.last}
 for(const el of base.querySelectorAll('[title],[aria-label],[placeholder],[alt]')){if(el.closest('[translate="no"],.language-menu'))continue;let map=attrs.get(el)||{};for(const key of ['title','aria-label','placeholder','alt']){if(!el.hasAttribute(key))continue;const val=el.getAttribute(key);let entry=map[key];if(!entry||entry.last!==val)entry={original:val};entry.last=t(entry.original);map[key]=entry;if(val!==entry.last)el.setAttribute(key,entry.last)}attrs.set(el,map)}
 document.documentElement.lang=lang()==='pt'?'pt-BR':lang();
}
function control(){return '<div class="language-control" data-language-control><button type="button" class="line language-trigger" aria-label="Idioma" aria-expanded="false"><i data-lucide="globe"></i><span>'+lang().toUpperCase()+'</span><i data-lucide="chevron-down"></i></button><div class="language-menu" hidden></div></div>'}
function refreshMenu(){const region=(navigator.language||'pt-BR').split('-')[1]||detected().toUpperCase();for(const c of document.querySelectorAll('[data-language-control]')){c.querySelector('.language-trigger span').textContent=lang().toUpperCase();const menu=c.querySelector('.language-menu');menu.replaceChildren();for(const [value,name,short] of [['auto',t('Automático (país)'),region.toUpperCase()],...codes.map((v,i)=>[v,names[i],v.toUpperCase()])]){const b=document.createElement('button');b.type='button';b.dataset.language=value;b.setAttribute('aria-pressed',String(mode===value));const a=document.createElement('span');a.textContent=name;const z=document.createElement('span');z.textContent=short+(mode===value?' ✓':'');b.append(a,z);menu.append(b)}}}
function setLanguage(value){if(value!=='auto'&&!codes.includes(value))return;mode=value;try{localStorage.setItem('formiga-language',mode)}catch{}localize();refreshMenu();}
document.addEventListener('click',e=>{const opt=e.target.closest('[data-language]'),trigger=e.target.closest('.language-trigger');for(const c of document.querySelectorAll('[data-language-control]')){const b=c.querySelector('.language-trigger'),menu=c.querySelector('.language-menu');const open=trigger===b&&menu.hidden;menu.hidden=!open;b.setAttribute('aria-expanded',String(open))}if(opt){const parent=opt.closest('[data-language-control]');setLanguage(opt.dataset.language);parent?.querySelector('.language-trigger')?.focus()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')for(const c of document.querySelectorAll('[data-language-control]')){const menu=c.querySelector('.language-menu');if(!menu.hidden){menu.hidden=true;const b=c.querySelector('.language-trigger');b.setAttribute('aria-expanded','false');b.focus()}}});
let scheduled=false;const observer=new MutationObserver(()=>{if(scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;localize();for(const c of document.querySelectorAll('[data-language-control]'))if(!c.querySelector('.language-menu button'))refreshMenu()})});
observer.observe(document.body,{subtree:true,childList:true,characterData:true});
window.FormigaI18n={t,localize,control,refreshMenu,setLanguage,lang};localize();
})();
