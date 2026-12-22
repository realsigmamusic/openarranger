# Padrão de releases

## Convenções

- **Tag:** `vMAJOR.MINOR.PATCH` (ex.: `v2.5.0`). Deve coincidir com o `CACHE_NAME` do `sw.js`, que é a versão exibida no app.
- **Título do release:** `OpenArranger vX.Y.Z`.
- **Versionamento:** MAJOR para mudança que quebra compatibilidade (ex.: formato de `.style`/`.kit`); MINOR para recurso novo; PATCH para correção ou ajuste interno.
- **Seções:** use apenas as que se aplicam, sempre nesta ordem: Novidades, Melhorias, Correções, Notas de atualização.
- **Redação:** português, frases curtas, verbos no passado ou substantivos (“Adicionado…”, “Corrigido…”) — escolha um e mantenha em todos os releases. Descreva o efeito para o músico, não o arquivo alterado.
- **Pré-lançamento:** marque “Set as a pre-release” quando for o caso.
- **Rodapé:** sempre o link do changelog completo.

## Modelo

```markdown
## Novidades
- **Nome do recurso:** o que faz e quando usar, em uma ou duas frases.

## Melhorias
- Descrição curta da melhoria.

## Correções
- Descrição curta do problema corrigido.

## Notas de atualização
- O app é um PWA: recarregue a página (ou feche e reabra o app instalado) para receber a nova versão.
- Compatibilidade: informe se `.style`, `.kit` ou gravações anteriores continuam funcionando.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/vANTERIOR...vNOVA
```

---

# Versões anteriores

## v3.3.1

**Título:** `OpenArranger v3.3.1`

```markdown
## Novidades
- **Kit factory mais completo:** o NakedDrumKit ganhou 13 peças novas, escolhidas de ouvido e tratadas para sentar junto da bateria — clap, agogô grave e agudo, apitos de samba curto e longo, wood block grave e agudo, triângulo aberto e abafado, jingle bells e os cliques sintéticos de metrônomo (Square Click, Metronome Click e Metronome Bell). O kit agora cobre 47 das 61 notas do mapa GM2, então rhythm que pede essas peças toca com a peça certa, não com silêncio.

## Melhorias
- **Choke no padrão SFZ:** o corte entre peças (chimbal aberto cortado pelo fechado, triângulo aberto cortado pelo abafado, um apito cortando o outro) agora segue a semântica oficial do formato SFZ, a mesma do sfizz e dos outros players. O mesmo `.kit` se comporta igual no OpenArranger e fora dele, e kit feito no padrão passa a funcionar certo no app.
- Os dois kits de fábrica (Ayotte e Pearl) ganharam canais nomeados no SFZ — Kick, Snare, Hi-Hat, Toms, Cymbals e Percussion — preparando o caminho para um mixer por peça no futuro.

## Correções
- Corrigido o volume do bongo agudo, que estava bem mais baixo que o grave; agora o par conversa de igual para igual.
- Corrigido o choke do chimbal no Kit1, que estava invertido em relação ao Kit2.

## Notas de atualização
- O app é um PWA: recarregue a página (ou feche e reabra o app instalado) para receber a versão 3.3.1. O kit de fábrica é atualizado sozinho na sua biblioteca; se você tinha excluído ele, ele não volta.
- Atenção a quem cria kits: se o seu `.kit` usava `group`/`off_by` no dialeto antigo do app (o `off_by` na peça que corta), o choke inverteu — agora vale o padrão SFZ, com o `off_by` na peça que é cortada. Styles, gravações e associações de teclado e pedal continuam compatíveis.
- Continua grátis, aberto e sem login.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v3.3.0...v3.3.1
```

---

## v3.3.0

**Título:** `OpenArranger v3.3.0`

```markdown
## Novidades
- **Soundcheck:** tela de passagem de som com o kit peça por peça num teclado vertical — cada tecla com o nome do sample do jeito que o criador escreveu, velocity pela posição do toque (esquerda fraca, direita forte) e seletor Rhythm/SubRhythm. Dá para ouvir cada peça sozinha, sem tocar variação nenhuma e sem entrar na gravação, e corrigir na hora: os volumes dos canais e o EQ global moram na mesma tela.
- **Painel novo:** a tela ganhou cara de aparelho. O LCD mostra style e BPM grandes, os kits dos dois canais, LEDs do compasso que acompanham qualquer fórmula (2/4, 3/4, 4/4, 6/8, 12/8…) com o número do tempo, Quant e o botão **i** sempre no canto direito. Abaixo, uma fileira discreta de quatro botões do mesmo tamanho: **Import**, **Soundcheck**, **Learn** e **Library**. Os pads de performance não mudaram.
- **Import único:** um botão só importa `.style` e `.kit`, juntos se quiser — o app separa pela extensão, e um style que declara um kit importado junto já encontra o kit.

## Melhorias
- Escolher pelo LCD: tocar no nome do style abre a lista de styles direto, sem popup no meio; tocar nos nomes dos kits abre a escolha dos dois canais.
- Os volumes Rhythm/SubRhythm saíram da tela de performance e foram para o Soundcheck: volume de canal é ajuste de antes de tocar, não de durante.
- O botão **REC** ficou sozinho no topo; ouvir a última gravação agora é na **Library**, junto de gerenciar e excluir styles e kits.
- O botão voltar do Android fecha o Soundcheck e devolve à tela de performance, em vez de sair do app.
- Tocar no rótulo **BPM** devolve o andamento original do style.

## Notas de atualização
- O app é um PWA: recarregue a página (ou feche e reabra o app instalado) para receber a versão 3.3.0. Se estiver tocando ou com o pedal conectado, o botão **Atualizar o app** avisa antes, porque a recarga para a música e desconecta o pedal.
- Compatível com `.style`, `.kit`, gravações e associações de teclado e pedal existentes. Nenhuma função foi removida — só mudou de endereço.
- Continua grátis, aberto e sem login.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v3.2.0...v3.3.0
```

## v3.2.0

**Título:** `OpenArranger v3.2.0`

```markdown
## Novidades
- **EQ global:** botão **EQ** no LCD abre cinco faders verticais — highpass, graves, médios, agudos e lowpass — para adaptar o som ao ambiente e à caixa de som sem mexer nos samples do kit. Vale para Rhythm e SubRhythm juntos, fica salvo no aparelho e dois toques rápidos num fader zeram só aquela banda.
- **Dois styles de fábrica:** além do **8Beat**, animado, o app agora traz o **16Beat**, lento para baladas — os dois com viradas contextualizadas preenchidas, para a primeira impressão já mostrar o que o app faz rápido e devagar.
- **Mais percussão no kit de fábrica:** tambourine, cowbell, vibraslap, cabasa, maracas, claves, shaker e bell tree entraram no kit, em General MIDI, com EQ e volume calibrados junto do resto da bateria.

## Melhorias
- Quem já usa o app recebe o kit e os styles de fábrica atualizados na primeira abertura, substituindo os de mesmo nome sem duplicar a biblioteca e sem trocar o que você já estava tocando. Item de fábrica excluído não volta.
- O chimbal aberto não se corta mais sozinho: uma batida fraca depois de uma forte soma como num prato de verdade, e o fechado continua cortando o aberto.

## Notas de atualização
- O app é um PWA: recarregue a página (ou feche e reabra o app instalado) para receber a versão 3.2.0. Se estiver tocando ou com o pedal conectado, o botão **Atualizar o app** avisa antes, porque a recarga para a música e desconecta o pedal.
- Compatível com `.style`, `.kit`, gravações e associações de teclado e pedal existentes.
- Continua grátis, aberto e sem login.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v3.1.1...v3.2.0
```

## v3.1.0

**Título:** `OpenArranger v3.1.0`

```markdown
## Novidades
- **Pedal contextual — Tocando e Parado:** o mesmo switch do pedal agora pode fazer uma coisa com a música tocando e outra com ela parada. Na tela de Controles, cada função ganhou duas áreas de Learn, **Tocando** e **Parado**; o app decide pelo estado no instante em que você pisa, sem banco, sem combinação e sem atraso. Com um pedal de 4 switches, um mapa que funciona bem ao vivo: tocando, **Variação −, Variação +, Fill, ReSync**; parado, os mesmos switches viram **style anterior, próximo style, Tap Tempo e Play**. Quem não usa ReSync pode mapear outra função no lugar — o mapa é seu.
- **Style anterior / próximo style:** dois comandos novos para navegar pela biblioteca sem tirar a mão do instrumento, mapeáveis no pedal (e no teclado). Ao trocar, o kit declarado pelo style entra junto, como já acontecia.
- **BPM de volta ao do style:** o ícone **↺** ao lado do rótulo **Bpm** devolve o andamento original do style carregado, tocando ou parado — útil depois de ajustar o BPM para uma música e querer voltar ao ponto de partida. Também é um comando mapeável no pedal e no teclado.
- **Percussão no kit de fábrica:** o kit agora traz sticks (31), side stick (37), bongôs (60/61) e congas (62–64) em General MIDI, além da bateria — amostras da VCSL e do FreePats World Percussion (CC0), com EQ e volume calibrados para sentar junto do kit. E o style de fábrica **8BeatPop**, já editado para usar a percussão.

## Correções
- Corrigido o layout em telas baixas: o LCD e a grade de pads agora têm proporções fixas da tela, então um nome de style ou kit comprido não espreme mais os pads nem deixa botão cortado fora da tela.

## Notas de atualização
- O app é um PWA: recarregue a página (ou feche e reabra o app instalado) para receber a versão 3.1.0. Se estiver tocando ou com o pedal conectado, o botão **Atualizar o app** avisa antes, porque a recarga para a música e desconecta o pedal.
- Quem já tinha switches associados não perde nada: a associação antiga vale para Tocando e Parado, e você refina depois se quiser.
- Compatível com `.style`, `.kit`, gravações e associações de teclado existentes.
- Continua grátis, aberto e sem login.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v3.0.0...v3.1.0
```

## v3.0.0

**Título:** `OpenArranger v3.0.0`

```markdown
## Novidades
- **Pedal MIDI:** agora dá para comandar o OpenArranger com o pé, por pedal Bluetooth ou USB (desenvolvido com o M-VAVE Chocolate) — as mãos ficam no violão ou na guitarra e quem solta a virada é o pé. Na tela de Controles, cada função ganhou uma coluna **Pedal**: toque nela e pise no switch que vai comandá-la. Não precisa configurar o pedal nem saber o que é CC ou Program Change; o app entende a mensagem que ele manda e guarda a associação no aparelho, sem login.
- **Comando Fill:** solta a virada da variação atual e volta para a mesma Main — no Main B, toca o Fill In BB e retorna ao Main B. Um switch só para virada, sem gastar quatro com Fill In A/B/C/D. Com um pedal de 4 switches, um mapa que funciona bem ao vivo: **Variação −, Variação +, Fill, ReSync**.
- **Kit e style de fábrica:** o app já abre com um kit de bateria próprio (duas caixas para escolher: Ayotte e Pearl) e um style de demonstração na biblioteca — abriu, tocou, sem baixar e importar nada antes. São itens comuns da biblioteca: dá para excluir, e quem já tem a sua não perde nada.
- **O style lembra o kit dele:** cada style pode declarar qual kit usa em cada canal, e ao trocar de style os kits certos entram sozinhos. Se o kit declarado não estiver na biblioteca, o style abre com o kit atual e o app avisa — nada trava no meio do show.
- **Créditos e informações no app:** o botão **i** agora mostra os créditos do projeto e os dados do style carregado (BPM, fórmula de compasso, canais e kits declarados e selecionados), além de um botão **Atualizar o app** para buscar a versão nova sem precisar fechar e reabrir.

## Notas de atualização
- O app é um PWA: recarregue a página (ou feche e reabra o app instalado) para receber a versão 3.0.0. Se estiver tocando ou com o pedal conectado, o botão **Atualizar o app** avisa antes, porque a recarga para a música e desconecta o pedal.
- No celular, o pedal Bluetooth conecta pelo botão **Conectar pedal Bluetooth** em Controles (o Chocolate aparece como **FootCtrl**) — não precisa parear antes nas configurações do aparelho. O suporte a MIDI em páginas web existe no Chrome; no iPhone, o Safari não oferece esse recurso.
- Compatível com `.style`, `.kit`, gravações e associações de teclado existentes. Restaurar os padrões das teclas não mexe nas associações do pedal.
- Continua grátis, aberto e sem login.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v2.9.2...v3.0.0
```

## v2.9.0

**Título:** `OpenArranger v2.9.0`

```markdown
## Novidades
- **Botão Cancel:** o botão de "arrependi" do palco. Se uma virada, Intro, Ending ou Break foi enfileirado por engano, o Cancel desfaz antes de entrar. E se a virada já entrou atrasada, apertar Cancel sai dela no próximo tempo e volta para a Main no tempo correspondente, sem perder a sincronia — o estrago fica limitado a um tempo. No teclado, a tecla padrão é **N**, e dá para remapear no modo Learn como qualquer outro comando.

## Melhorias
- **ReSync na metade do compasso:** o ReSync agora quebra o compasso sempre no meio — em 4/4, vira um compasso de 2/4. A janela para acertar ficou bem maior tocando, e apertar depois da metade não corta nada: nada de compasso de 1/4 ou 3/4 acidental para consertar no meio da música. Vale para qualquer fórmula: 3/4 vira 2/4, 6/8 vira 3/8, 12/8 vira 6/8.

## Correções
- Corrigido o foco preso nas caixas de seleção: depois de trocar o ritmo, um kit ou a quantização, o teclado volta a responder na hora — o Espaço toca sem precisar clicar em um botão antes.

## Notas de atualização
- O app é um PWA: recarregue a página (ou feche e reabra o app instalado) para receber a versão 2.9.0.
- Compatível com `.style`, `.kit`, gravações e associações de teclado existentes. Quem já usa o teclado recebe a tecla **N** do Cancel automaticamente, sem perder o mapa próprio.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v2.8.0...v2.9.0
```

## v2.8.0

**Título:** `OpenArranger v2.8.0`

```markdown
## Novidades
- **Controle pelo teclado do computador:** agora dá para comandar o OpenArranger pelo teclado de um notebook, sem tocar na tela. Ideal para quem toca com o notebook ao lado e as mãos no instrumento.
- **Modo Learn:** no botão **Teclas**, cada função tem um botão **Learn** — clique, pressione a tecla desejada e ela passa a comandar aquela função. Você escolhe quais funções quer controlar pelo teclado, do seu jeito. As associações ficam salvas no aparelho, sem login e sem enviar dado nenhum.
- **Mapa padrão ergonômico:** o app já vem com teclas pensadas para o teclado de notebook — Espaço (Start/Stop), `Q`/`W`/`E` (Ending A–C), `A`/`S`/`D` (Intro A–C), `Z`/`X`/`C`/`V` (Fill In A–D), `B` (Break), `←`/`→` (Variação −/+), `↑`/`↓` (BPM +/−), `;` (Tap Tempo) e `/` (ReSync). Apertar a tecla da Main atual reinicia a seção do compasso 1, igual a clicar nela na tela.
- Se uma tecla já estiver associada a outra função, o app avisa antes de trocar — nada é substituído em silêncio. Também dá para limpar uma tecla, limpar todas ou restaurar o mapa padrão.

## Notas de atualização
- O app é um PWA: recarregue a página (ou feche e reabra o app instalado) para receber a versão 2.8.0.
- As teclas `;` e `/` funcionam tanto em teclado ABNT2 quanto americano.
- Compatível com `.style`, `.kit` e gravações existentes.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v2.7.0...v2.8.0
```

## v2.7.0

**Título:** `OpenArranger v2.7.0`

```markdown
## Novidades
- **Variação + / −:** dois botões para navegar entre as variações A → B → C → D (circular), executando a virada da variação de destino. Parado, apenas seleciona a Main.
- **Viradas contextualizadas:** o `style.json` aceita até 16 viradas (`Fill In AA` até `Fill In DD`), escolhidas conforme a variação de origem e a de destino, e até 4 Breaks contextuais (`Break A` até `Break D`). Sem a combinação específica no style, vale o comportamento anterior.

## Melhorias
- Reorganização interna do código em módulos, sem mudança de comportamento.

## Notas de atualização
- O app é um PWA: recarregue a página (ou feche e reabra o app instalado) para receber a versão 2.7.0.
- Compatível com `.style` e `.kit` existentes.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v2.5.0...v2.7.0
```

## v2.5.0

**Título:** `OpenArranger v2.5.0`

```markdown
## Novidades
- **ReSync:** novo botão, entre o Break e o Start, que corrige o compasso ao vivo sem parar a música e sem mexer no BPM. A bateria termina o tempo atual e o próximo tempo vira o "1" de um compasso novo. Útil quando a cantora entra errada ou a música tem quebra de compasso (ex.: um 2/4 no meio de um 4/4).
  - O tamanho do compasso curto depende de quando você aperta: no tempo 1 gera 1/4, no tempo 2 gera 2/4, no tempo 3 gera 3/4. No último tempo não faz nada.
  - Seção e BPM não mudam. Fill, Break ou Ending enfileirado entra no novo "1".
  - Em seções com vários compassos, o compasso cortado conta como concluído e a música segue para o próximo.
  - Em compassos compostos, o corte respeita o `beatUnit` do `style.json` (ex.: `"4."` em 6/8 gera 2 pulsos).
- **Gravação MIDI com compasso curto:** o arquivo exportado registra a nova fórmula de compasso no início do compasso cortado e a volta à fórmula original no compasso seguinte.

## Notas de atualização
- O app é um PWA: recarregue a página (ou feche e reabra o app instalado) para receber a versão 2.5.0.
- Compatível com `.style` e `.kit` existentes.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v2.4.0...v2.5.0
```

## v2.4.0

**Título:** `OpenArranger v2.4.0`

```markdown
## Novidades
- **Biblioteca:** nova tela para gerenciar os styles e kits salvos, com opção de excluir os que não são mais usados.

## Notas de atualização
- Recarregue o app para receber a nova versão.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v2.3.5...v2.4.0
```

## v2.3.5

**Título:** `OpenArranger v2.3.5`

```markdown
## Melhorias
- Reorganização interna do código, sem mudança de comportamento.
- Styles de exemplo atualizados.

## Notas de atualização
- Recarregue o app para receber a nova versão.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v2.3.2...v2.3.5
```

## v2.3.2

**Título:** `OpenArranger v2.3.2`

```markdown
## Melhorias
- Lógica de mudança de BPM revisada.
- Geração do arquivo MIDI exportado revisada.
- Styles de exemplo atualizados.

## Notas de atualização
- Recarregue o app para receber a nova versão.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v2.3.1...v2.3.2
```

## v2.3.1 — Gravação e exportação MIDI

**Título:** `OpenArranger v2.3.1 — Gravação e exportação MIDI`

```markdown
## Novidades
- **Gravação ao vivo:** grave a performance e exporte como arquivo `.mid`, com BPM e fórmula de compasso preservados.
- **Reprodutor interno:** ouça a última gravação sem sair do app.

## Melhorias
- Cabeçalho redesenhado, com os botões de gravação e animações de estado.

## Notas de atualização
- Recarregue o app para receber a nova versão.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v2.1.2...v2.3.1
```

## v2.1.2

**Título:** `OpenArranger v2.1.2`

```markdown
## Novidades
- **Vibração:** os botões vibram ao serem tocados, confirmando o comando sem precisar olhar a tela (Android).

## Melhorias
- Botões padronizados na interface.
- Documentação atualizada.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v2.1.1...v2.1.2
```

## v2.1.1

**Título:** `OpenArranger v2.1.1`

```markdown
## Melhorias
- Botões de seções que não existem no style carregado agora ficam desabilitados.
- Novos estilos visuais para botões desabilitados e animações.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v2.1.0...v2.1.1
```

## v2.0.0

**Título:** `OpenArranger v2.0.0`

```markdown
## Novidades
- **SubRhythm:** segundo canal de ritmo independente, com seleção de kit e controle de volume próprios.
- Seletores de style e kit e controles de volume reformulados.
- O `style.json` exportado agora traz os canais `rhythm` e `subRhythm`.

## Notas de atualização
- Styles criados antes desta versão podem precisar ser reexportados para usar o SubRhythm.

**Changelog completo:** https://github.com/realsigmamusic/openarranger/compare/v1.0.0...v2.0.0
```

## v1.0.0

**Título:** `OpenArranger v1.0.0`

```markdown
## Novidades
- Primeira versão pública: arranjador de bateria para performance ao vivo, no navegador, com Mains, Fills, Intros, Endings e Breaks, funcionamento offline (PWA) e kits SFZ.
```
