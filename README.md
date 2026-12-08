# TreeWatch Urbano

Projeto individual do aluno #12. Cada vistoria registra espécie, risco de queda, inclinação do tronco, contato com rede elétrica, foto e coordenadas. Ao salvar uma vistoria de risco alto, o Android exibe uma notificação local sobre o protocolo de poda preventiva, se o usuário autorizar notificações.

## Supabase

1. Crie um projeto e execute `supabase/schema.sql` no SQL Editor. Use um projeto dedicado à atividade com o esquema inicial deste repositório.
2. Copie `.env.example` para `.env` e preencha a URL e a chave pública (publishable ou anon). Use a chave pública no cliente.
3. Cadastre um usuário no aplicativo. Se a confirmação de e-mail estiver habilitada, confirme o cadastro antes de entrar. Configure a URL do seu ambiente web nas opções de URL do Auth se for usá-la no redirecionamento de confirmação.

O bucket é privado. Cada conta pode consultar seus registros e acessar suas fotos por URL assinada. A coluna `foto_url` guarda o caminho do objeto para permitir a geração dessas URLs.

## Executar

Com Node.js 22:

```sh
npm install
npm run dev
```

No navegador, o campo de foto aceita um arquivo. A localização requer localhost ou HTTPS e permissão do navegador.

Para testar câmera e notificação nativas, use um dispositivo Android com a localização ligada. Instale o Android Studio, o SDK Android 35 e o JDK 21.

```sh
npm run android:sync
npx cap open android
```

A sincronização cria o diretório `android/` na primeira execução. Rode novamente depois de alterar a interface ou as variáveis do Supabase.

## GitHub Actions

Em **Settings → Secrets and variables → Actions → Variables**, configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. O workflow gera um APK de debug em pushes e pull requests para `main`, com opção de execução manual. Baixe `treewatch-urbano-debug` na seção de artefatos da execução. Sem as duas variáveis, o APK abre na tela de configuração.

Ao executar `npm install` pela primeira vez, inclua o `package-lock.json` no commit para usar `npm ci` na esteira.

## Verificação em sala

- Crie uma conta, entre, saia e confirme que o formulário exige sessão.
- Fotografe uma árvore, capture a localização e salve a vistoria. Reabra o aplicativo e confirme que o registro e a foto aparecem.
- Salve uma vistoria de risco alto e autorize notificações. Verifique a notificação de poda preventiva. Repita com risco baixo para conferir que a notificação é exclusiva do risco alto.
- Entre com outra conta e confirme que a primeira vistoria fica restrita ao seu autor.
