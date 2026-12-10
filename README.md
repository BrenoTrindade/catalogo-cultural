# Catálogo cultural

Site estático para divulgar peças de artesanato. O catálogo público tem busca por nome, categoria, loja e descrição, detalhes da peça, links para as lojas e uma placa pronta para impressão com QR Code do site.

## Atualizar o conteúdo

1. Abra o [editor publicado](https://brenotrindade.github.io/catalogo-cultural/editor.html).
2. Atualize os dados do catálogo e cadastre ou edite as lojas e ateliês.
3. Vincule as peças às lojas, inclua os links públicos e use **Baixar catalogo.json**. O rascunho fica no navegador. **Carregar catálogo publicado** substitui o rascunho pela versão pública.
4. Escolha **Enviar pelo GitHub** e envie o arquivo `catalogo.json` para a raiz do repositório. Confirme a alteração em `main`. O GitHub Pages publica a nova versão após o envio.
5. Abra o site público e confirme os dados. Use **QR para a feira** para imprimir ou salvar a placa em PDF. O endereço da placa continua válido após atualizar as peças.

Para ver o site localmente, execute `python -m http.server 8000` na pasta do projeto e abra `http://localhost:8000`.

## Créditos

- QR Code gerado com [qrcode-generator 2.0.4](https://www.npmjs.com/package/qrcode-generator), de Kazuhiko Arase, licença MIT.
- A foto de capa é do Wikimedia Commons e foi redimensionada. Os créditos e a licença aparecem no rodapé. Cada peça aponta para a página pública da própria loja, onde o visitante pode verificar preços e disponibilidade.
