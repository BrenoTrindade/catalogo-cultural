# Catálogo cultural

Vitrine digital de artesanato da Serra, no Espírito Santo. O catálogo reúne artesãos e ateliês, exemplos documentados de peças e técnicas e programação cultural local. A busca e os filtros permitem encontrar peças e abrir as fontes públicas. A placa para impressão tem um QR Code para o endereço público.

## Atualizar o conteúdo

1. Abra o [editor publicado](https://brenotrindade.github.io/catalogo-cultural/editor.html).
2. Atualize os dados do catálogo e cadastre ou edite as lojas e ateliês.
3. Vincule as peças às lojas, inclua os links públicos e use **Baixar catalogo.json**. O rascunho fica no navegador. **Carregar catálogo publicado** substitui o rascunho pela versão pública.
4. Escolha **Enviar pelo GitHub** e envie o arquivo `catalogo.json` para a raiz do repositório. Confirme a alteração em `main`. O GitHub Pages publica a nova versão após o envio.
5. Abra o site público e confirme os dados. Use **QR para a feira** para imprimir ou salvar a placa em PDF. O endereço da placa continua válido após atualizar as peças.

Para ver o site localmente, execute `python -m http.server 8000` na pasta do projeto e abra `http://localhost:8000`.

## Créditos

- QR Code gerado com [qrcode-generator 2.0.4](https://www.npmjs.com/package/qrcode-generator), de Kazuhiko Arase, licença MIT.
- A foto de capa é de Ricardo Freitas, via Wikimedia Commons, sob CC BY-SA 3.0. Foi redimensionada e é exibida com recorte. As peças apontam para suas fontes públicas. As entradas da agenda apontam para a programação oficial da Prefeitura da Serra.
