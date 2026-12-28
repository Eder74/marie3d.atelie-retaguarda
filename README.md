# Mariê 3D Ateliê: retaguarda

Área da equipe: pedidos, validação de estoque, produção, estoque e cadastro de itens. **Comece por este projeto**, porque ele cria o banco que o catálogo usa.

Abra `public/index.html` para experimentar. Sem o Firebase configurado, tudo fica só no seu navegador.

## 1. Preparar o Firebase (uma vez)

1. Em console.firebase.google.com, crie um projeto. O plano gratuito (Spark) serve.
2. **Firestore Database > Criar banco de dados**, em modo de produção, região `southamerica-east1` (São Paulo).
3. **Authentication > Começar > E-mail/senha > Ativar**. Na aba **Users**, adicione o e-mail e a senha da equipe e copie o **UID** do usuário.
4. No Firestore, **Iniciar coleção** com o nome `equipe`. No ID do documento, cole o UID. Adicione um campo qualquer, como `nome`. Repita para cada pessoa.
5. **Configurações do projeto > Seus apps > Web (</>)**. Registre um app e copie os dados para `public/firebase-config.js`, aqui e no projeto do catálogo.
6. **Hosting > Adicionar outro site**. Crie um site para a retaguarda, por exemplo `marie3d-interno`.

## 2. Preencher neste projeto

- `.firebaserc`: o ID do projeto.
- `firebase.json`: em `site`, o nome do site criado no passo 6.
- `public/firebase-config.js`: os dados do passo 5.
- `public/config.js`: o endereço do catálogo, para o botão "Ver catálogo".

## 3. Publicar

Com o Node.js instalado:

```
npm install -g firebase-tools
firebase login
firebase deploy
```

Isso publica a página **e as regras de segurança** do banco (`firestore.rules`). Sem as regras, o catálogo não consegue ler nem enviar pedidos.

## Subir no GitHub

Crie um repositório vazio e envie **o conteúdo desta pasta** (não o .zip). Pelo site: **Add file > Upload files** e arraste tudo. Pelo terminal:

```
git init
git add .
git commit -m "Primeira versão"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/marie3d-retaguarda.git
git push -u origin main
```

Prefira um repositório **privado** para este projeto.

Para o GitHub publicar sozinho a cada alteração, rode `firebase init hosting:github` nesta pasta e responda que **não** quer sobrescrever o `index.html`.

## Conferir antes de divulgar

1. Faça um pedido pelo catálogo, no celular. Ele deve aparecer aqui em segundos.
2. Abra este endereço em uma janela anônima. Só a tela de login pode aparecer.
3. Conte o estoque na aba **Estoque**. O que não foi contado aparece como "Por encomenda".

## Bom saber

- A segurança vem do login e das regras do banco, não do endereço escondido.
- As fotos cadastradas são reduzidas e guardadas no próprio Firestore, porque o Storage do Firebase exige plano pago.
- O pedido novo não mexe no estoque. Ao validar, o que existe é reservado e o que falta vai para produção.
- Os kits têm estoque próprio e não descontam as peças avulsas.
