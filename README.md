# Catálogo cultural

Site estático para divulgar as peças de um grupo cultural. O catálogo público tem busca por nome, categoria e descrição, detalhes da peça, contato e uma placa pronta para impressão com QR Code do site.

## Atualizar o conteúdo

1. Abra o [editor publicado](https://brenotrindade.github.io/catalogo-cultural/editor.html).
2. Remova as peças de demonstração. Preencha o nome e o contato público do parceiro.
3. Cadastre as peças e use **Baixar catalogo.json**. O rascunho fica no navegador.
4. Escolha **Enviar pelo GitHub** e envie o arquivo `catalogo.json` para a raiz do repositório. Confirme a alteração em `main`. O GitHub Pages publica a nova versão após o envio.
5. Abra o site público e confirme os dados. Use **QR para a feira** para imprimir ou salvar a placa em PDF. O endereço da placa continua válido após atualizar as peças.

Para ver o site localmente, execute `python -m http.server 8000` na pasta do projeto e abra `http://localhost:8000`.

## Créditos

- QR Code gerado com [qrcode-generator 2.0.4](https://www.npmjs.com/package/qrcode-generator), de Kazuhiko Arase, licença MIT.
- As fotos da demonstração são do Wikimedia Commons e foram redimensionadas. Os créditos e a licença aparecem no rodapé do site. Os itens de demonstração ilustram o funcionamento do sistema.
