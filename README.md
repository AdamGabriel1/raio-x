# Raio-X do GitHub

Digite um usuário do GitHub e veja os repositórios públicos como uma radiografia. Cada vértebra é um repositório: a largura é o tamanho, a costela é o tempo de vida, o brilho é o quanto o último envio é recente e o lápis lilás marca mais de um ano parado. Ao lado, o laudo conta em palavras.

Site estático em Canvas 2D, sem dependências, sem WebGL e sem servidor próprio.

```sh
python3 -m http.server     # abra http://localhost:8000/#torvalds
npm test                   # Node 22 ou mais novo
```

## Limites

- Sem login, o GitHub permite 60 consultas por hora por endereço de internet. Cada exame usa 3 e fica guardado na aba por uma hora.
- Aparecem até 100 repositórios, os de envio mais recente.
- Os batimentos vêm das 100 atividades públicas mais recentes, que o GitHub guarda por tempo limitado. Contam envios, não commits.
- Se a consulta do perfil inicial falhar, o site mostra `dados/exemplo.json`, com a data em que foi guardado.
- Repositórios da linguagem OFS são reconhecidos pelo nome ou pela descrição, a mesma regra do `sistema-solar`.

Visual: `css/tokens.css`, `components.css` e `tema.css` são cópias do design system do [portfolio](https://github.com/AdamGabriel1/portfolio) usadas no blog. Só `css/styles.css` é deste site.

## Licença

MIT. Veja [LICENSE](LICENSE).
